"""Same-origin sessions backed by Supabase Auth."""
import base64
import hashlib
import os
import secrets
from typing import Annotated
from urllib.parse import urlencode, urlsplit
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from services.llm_service import gemini_access

router = APIRouter(prefix="/auth", tags=["Account"])
COOKIE = "lrs_session"
PKCE_COOKIE = "lrs_google_pkce"
GOOGLE_CALLBACK = "/api/auth/google/callback"


def auth_settings():
    url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY", "").strip()
    parsed = urlsplit(url)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username
            or parsed.path or parsed.query or parsed.fragment or not key):
        raise HTTPException(503, "Sign-up and sign-in are unavailable until the account service is connected.")
    return url, key


async def provider(method, path, token=None, **kwargs):
    url, key = auth_settings()
    headers = {"apikey": key}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            return await client.request(method, url + "/auth/v1/" + path, headers=headers, **kwargs)
    except httpx.HTTPError:
        raise HTTPException(503, "Account service is temporarily unavailable.") from None


def response_data(response):
    try:
        value = response.json()
        if isinstance(value, dict):
            return value
    except ValueError:
        pass
    raise HTTPException(503, "Account service returned an invalid response.")


def account(data):
    try:
        user_id = str(UUID(data["id"]))
        email = data["email"]
        if data["email_confirmed_at"] and isinstance(email, str) and email and not data.get("is_anonymous"):
            return {"id": user_id, "email": email, "gemini_access": gemini_access(email)}
    except (KeyError, TypeError, ValueError, AttributeError):
        pass
    raise HTTPException(401, "Sign in with a verified email address.")


async def current_account(request: Request):
    token = request.cookies.get(COOKIE)
    if not token:
        raise HTTPException(401, "Sign in to use live reviews.")
    response = await provider("GET", "user", token=token)
    if response.status_code in (401, 403):
        raise HTTPException(401, "Your session has expired. Sign in again.")
    if not response.is_success:
        raise HTTPException(503, "Account service is temporarily unavailable.")
    return account(response_data(response))


CurrentAccount = Annotated[dict, Depends(current_account)]


def app_origin(request: Request):
    return os.getenv("PUBLIC_ORIGIN", "").rstrip("/") or f"{request.url.scheme}://{request.url.netloc}"


def same_origin(request: Request):
    if request.headers.get("origin") != app_origin(request):
        raise HTTPException(403, "Open the account form from the application website.")


def secure_cookies():
    return os.getenv("SESSION_SECURE", "true").lower() != "false"


async def credentials(request: Request):
    same_origin(request)
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
        raise HTTPException(415, "Send account details as JSON.")
    try:
        data = await request.json()
        email = data["email"].strip()
        password = data["password"]
        if not 3 <= len(email) <= 254 or "@" not in email or not isinstance(password, str) or not 1 <= len(password) <= 128:
            raise ValueError
    except (KeyError, TypeError, ValueError, AttributeError):
        raise HTTPException(422, "Enter a valid email and password.") from None
    return {"email": email, "password": password}


@router.post("/signup")
async def signup(request: Request):
    details = await credentials(request)
    if len(details["password"]) < 8:
        raise HTTPException(422, "Use at least eight characters for the password.")
    response = await provider("POST", "signup", params={"redirect_to": app_origin(request) + "/"}, json=details)
    if response.status_code == 429:
        raise HTTPException(429, "Too many signup attempts. Try again later.")
    if response.status_code in (401, 403, 404):
        raise HTTPException(503, "Email signup is unavailable. Check the account service configuration.")
    if response.status_code >= 500:
        raise HTTPException(503, "Signup is temporarily unavailable.")
    if not response.is_success:
        error = response_data(response)
        code = error.get("error_code") or error.get("code")
        if code in ("email_address_not_authorized", "signup_disabled"):
            raise HTTPException(503, "Public email signup is unavailable until confirmation email delivery is configured.")
        if code not in ("user_already_exists", "email_exists"):
            raise HTTPException(400, "Signup could not be completed. Check your email and choose a stronger password.")
    return {"message": "Check your email for a confirmation link, then sign in. If you already have an account, sign in instead."}


@router.post("/login")
async def login(request: Request, response: Response):
    details = await credentials(request)
    result = await provider("POST", "token?grant_type=password", json=details)
    if result.status_code == 429:
        raise HTTPException(429, "Too many sign-in attempts. Try again later.")
    if result.status_code >= 500:
        raise HTTPException(503, "Sign-in is temporarily unavailable.")
    if not result.is_success:
        raise HTTPException(401, "Check your email, password and email verification.")
    return set_session(response, response_data(result))


def set_session(response, data):
    user = account(data.get("user"))
    token = data.get("access_token")
    expiry = data.get("expires_in")
    if not isinstance(token, str) or not token or not isinstance(expiry, int) or expiry <= 0:
        raise HTTPException(503, "Account service returned an invalid session.")
    response.set_cookie(
        COOKIE, token, max_age=min(expiry, 3600), httponly=True,
        secure=secure_cookies(),
        samesite="strict", path="/api",
    )
    response.headers["Cache-Control"] = "no-store"
    return user


@router.post("/google")
async def start_google(request: Request, response: Response):
    same_origin(request)
    url, _ = auth_settings()
    if os.getenv("GOOGLE_SIGN_IN_ENABLED", "false").lower() != "true":
        raise HTTPException(503, "Google sign-in is waiting for provider setup. Use email if it is available.")
    verifier = secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    redirect = app_origin(request) + GOOGLE_CALLBACK
    params = urlencode({
        "provider": "google", "redirect_to": redirect,
        "code_challenge": challenge, "code_challenge_method": "s256",
    })
    response.set_cookie(PKCE_COOKIE, verifier, max_age=600, httponly=True, secure=secure_cookies(),
                        samesite="lax", path=GOOGLE_CALLBACK)
    return {"url": f"{url}/auth/v1/authorize?{params}"}


@router.get("/google/callback")
async def complete_google(request: Request, code: str = "", error: str = ""):
    response = RedirectResponse("/?signin=google", status_code=303)
    response.delete_cookie(PKCE_COOKIE, path=GOOGLE_CALLBACK, secure=secure_cookies(),
                           httponly=True, samesite="lax")
    response.headers["Referrer-Policy"] = "no-referrer"
    verifier = request.cookies.get(PKCE_COOKIE)
    if error or not code or len(code) > 512 or not verifier or not 43 <= len(verifier) <= 128:
        return response
    if os.getenv("GOOGLE_SIGN_IN_ENABLED", "false").lower() != "true":
        return response
    try:
        result = await provider("POST", "token?grant_type=pkce",
                                json={"auth_code": code, "code_verifier": verifier})
        if result.is_success:
            set_session(response, response_data(result))
            response.headers["Location"] = "/"
    except HTTPException:
        pass
    return response


@router.get("/session")
async def session(user: CurrentAccount, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return user


@router.post("/logout", status_code=204)
async def logout(request: Request):
    same_origin(request)
    response = Response(status_code=204)
    response.delete_cookie(COOKIE, path="/api")
    response.headers["Cache-Control"] = "no-store"
    return response
