"""SQLite archives of completed responses. Submitted source is never an input."""
import json
import os
import sqlite3
import time
from datetime import datetime, timezone
from contextlib import closing
from pathlib import Path

from schemas.analysis_schema import AnalysisResponse

DEFAULT_PATH = Path(__file__).resolve().parents[1] / "storage/reviews.sqlite3"


class ReviewStore:
    def __init__(self, path=None):
        self.path = Path(path or os.getenv("REVIEW_DB_PATH") or DEFAULT_PATH)

    def connect(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        db = sqlite3.connect(self.path)
        try:
            with db:
                db.execute("BEGIN IMMEDIATE")
                db.execute("CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, stamp TEXT NOT NULL, summary TEXT NOT NULL, snapshot TEXT NOT NULL, owner_id TEXT)")
                if "owner_id" not in {column[1] for column in db.execute("PRAGMA table_info(reviews)")}:
                    db.execute("ALTER TABLE reviews ADD COLUMN owner_id TEXT")
                db.execute("CREATE INDEX IF NOT EXISTS reviews_owner_stamp ON reviews (owner_id, stamp DESC)")
                db.execute("CREATE TABLE IF NOT EXISTS review_usage (owner_id TEXT NOT NULL, created_at INTEGER NOT NULL)")
                db.execute("CREATE INDEX IF NOT EXISTS review_usage_time ON review_usage (created_at)")
        except Exception:
            db.close()
            raise
        return db

    def save(self, result, owner_id=None):
        summary = dict(id=result.analysis_id, filename=result.filename, language=result.language,
                       date=result.timestamp, timestamp=int(datetime.strptime(result.timestamp, "%Y-%m-%d %H:%M:%S UTC").replace(tzinfo=timezone.utc).timestamp()*1000),
                       projectName=result.project_name or "", linesOfCode=result.lines_of_code,
                       mode="LIVE_FASTAPI", benchmarkId="", status="COMPLETED",
                       defectProbability=result.defectPrediction.defectProbability if result.defectPrediction else None)
        if result.local_timestamp and result.time_zone:
            summary.update(localTimestamp=result.local_timestamp, timeZone=result.time_zone)
        with closing(self.connect()) as db, db:
            db.execute("INSERT INTO reviews (id, stamp, summary, snapshot, owner_id) VALUES (?, ?, ?, ?, ?)",
                       (result.analysis_id, result.timestamp, json.dumps(summary), result.model_dump_json(), owner_id))

    def summaries(self, limit, offset, owner_id=None, *, scored_only=False):
        with closing(self.connect()) as db:
            return [json.loads(row[0]) for row in db.execute(
                "SELECT summary FROM reviews WHERE owner_id IS ? "
                "AND (NOT ? OR json_type(summary, '$.defectProbability') IN ('integer', 'real')) "
                "ORDER BY stamp DESC, rowid DESC LIMIT ? OFFSET ?",
                (owner_id, scored_only, limit, offset))]

    def get(self, review_id, owner_id=None):
        with closing(self.connect()) as db:
            row = db.execute("SELECT snapshot FROM reviews WHERE id=? AND owner_id IS ?", (review_id, owner_id)).fetchone()
            return AnalysisResponse.model_validate_json(row[0]) if row else None

    def reserve_review(self, owner_id, account_limit, global_limit):
        now = int(time.time())
        with closing(self.connect()) as db, db:
            # A write lock covers both the quota check and reservation.
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM review_usage WHERE created_at <= ?", (now - 3600,))
            total, owned = db.execute(
                "SELECT COUNT(*), COUNT(CASE WHEN owner_id = ? THEN 1 END) FROM review_usage", (owner_id,)
            ).fetchone()
            limits = []
            if owned >= account_limit:
                retry = db.execute(
                    "SELECT created_at FROM review_usage WHERE owner_id = ? ORDER BY created_at DESC LIMIT 1 OFFSET ?",
                    (owner_id, max(0, account_limit - 1)),
                ).fetchone()
                limits.append(((retry[0] if retry else now) + 3600, "account"))
            if total >= global_limit:
                retry = db.execute(
                    "SELECT created_at FROM review_usage ORDER BY created_at DESC LIMIT 1 OFFSET ?",
                    (max(0, global_limit - 1),),
                ).fetchone()
                limits.append(((retry[0] if retry else now) + 3600, "workspace"))
            if limits:
                return max(limits)
            db.execute("INSERT INTO review_usage VALUES (?, ?)", (owner_id, now))
            return None
