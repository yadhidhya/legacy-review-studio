# Legacy Review Studio

**AI-assisted code review for legacy systems**

Legacy Review Studio helps students and maintainers review one source file at a time. Paste or upload code and inspect the findings, suggested corrections, and available risk estimates. Saved reviews can be reopened or exported as an audit report.

[Open the AWS workspace](https://legacy-review-studio.3-111-239-73.sslip.io/workspace) · [Read the beginner's PDF guide](output/pdf/Legacy-Review-Studio-Complete-Guide.pdf) · [Try the demo files](output/mentor-demo)

## Try your first review

1. Open **Benchmark Demo** to explore prewritten examples without signing in.
2. Switch to **Live API** and sign in to analyze your own file. Hosted sign-in uses Supabase with confirmed email or **Continue with Google** when enabled.
3. Open **Code Review**, paste or upload one file, and check its language. Choose **Run Analysis**. Eligible accounts can opt into Gemini for that submission.
4. Read the engine name and status on each result. A scan that completes with zero findings is different from a scanner that could not run.
5. Open **Analysis History** to reopen a saved result. **Audit Reports** can print a receipt or export the selected response as JSON.

## What the review can show

| Result | Scope |
| --- | --- |
| **Static analysis** | PMD for Java, Ruff for Python, Biome for JavaScript and TypeScript, Revive for Go, and targeted ast-grep rules for C, C++ and Rust. These scanners inspect one file. Docker bundles the tools. |
| **Java boundary finding** | After a successful Java scan, a separate project rule checks some documented integer discount thresholds. Optional SonarQube results are tracked separately. |
| **Gemini review** | Eligible users can choose to send their file to Google Gemini. The backend checks the format and line references of the response. Verify suggestions against the code and intended behavior. |
| **ML defect prediction** | A logistic regression model trained on the LINE-DP Java file-level dataset scores nine source measurements. The score estimates risk at file level. |
| **SHAP explanation** | SHAP LinearExplainer shows which Java measurements moved the model score from a training reference. Contributions use log-odds and describe the model's behavior. |

Java has a trained prediction model and live SHAP. The other seven supported languages can still use their scanners and eligible Gemini review. Cross-file analysis and running submitted programs are outside the review scope.

### Rehearse with a concrete bug

In [DiscountCalculator.java](output/mentor-demo/DiscountCalculator.java), a comment promises a ₹100 discount on bills of ₹1,000 or more. The comparison uses `>`. At exactly ₹1,000 it returns ₹1,000. The [corrected example](output/mentor-demo/DiscountCalculatorFixed.java) uses `>=` and returns ₹900.

Both files can receive the same ML score because the comparison edit leaves the nine model inputs unchanged. Use the boundary test to decide whether the business rule holds. [AuditUndefined.py](output/mentor-demo/AuditUndefined.py) gives a shorter non-Java example with an undefined name.

## How it works

```mermaid
flowchart LR
    A[React workspace] --> B[FastAPI]
    B --> C[Supabase Auth]
    B --> D[Local static scanner]
    B --> E[Gemini when selected and permitted]
    B --> F[Java logistic regression]
    F --> G[Linear SHAP]
    B --> H[(SQLite review history)]
```

The browser submits a file to `POST /api/analyze`. FastAPI validates the account, input and submission quota, then coordinates the available checks. It records each service's outcome and tries to save the combined response. Reopening a saved review retrieves its snapshot by ID and account ownership.

| Location | Purpose |
| --- | --- |
| `src/` | React and TypeScript workspace, views, themes and API client |
| `backend/routers/` and `backend/schemas/` | FastAPI endpoints and typed request and response records |
| `backend/services/` | Scanners, Gemini, feature extraction, prediction, SHAP and SQLite persistence |
| `backend/models/` and `backend/data/README.md` | Versioned model, measured evaluation and dataset provenance |
| `backend/tests/` | Service, schema, access, storage and analysis checks |
| `android/` and `public/downloads/` | Android launcher source and release package |
| `Dockerfile` and `DEPLOYMENT.md` | Container recipe and hosted configuration |
| `output/mentor-demo/` and `output/pdf/` | Small review examples and the project manual |

## Run locally on Windows

Use Node.js 24 and Python 3.11 for the documented setup. Run these commands in PowerShell from the repository root.

```powershell
npm.cmd ci
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

In one terminal at the repository root, start the frontend.

```powershell
npm.cmd run dev
```

In a second terminal at the repository root, start the API.

```powershell
Set-Location backend
$env:Path = (Resolve-Path ..\.venv\Scripts).Path + ";" + $env:Path
..\.venv\Scripts\python.exe -B -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Open [the local workspace](http://127.0.0.1:3000/). Vite forwards `/api` requests to FastAPI. [API documentation](http://127.0.0.1:8000/docs) and [service health](http://127.0.0.1:8000/api/health) are served by FastAPI.

- **Benchmark Demo** works from the frontend with its bundled examples.
- **Live API** needs a configured test Supabase project. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SESSION_SECURE=false` for local HTTP in your private `backend/.env`. Use the exact local origin in your auth settings.
- **Scanning** needs the selected executable on the backend's PATH. Docker bundles all five scanner tools. Set `SONARQUBE_ENABLED=false` when you have no separate SonarQube server.
- **Gemini** needs server-side setup. See [.env.example](.env.example) for safe examples and [deployment notes](DEPLOYMENT.md) for provider and Docker configuration.

## Model evidence

The Java v2 model fitted **25,128** file-level observations. Evaluation used **23,572** observations from the held-out Camel, Hive, and Lucene projects. A positive label identifies a released file associated with a later bug fix under the dataset's methodology.

| Measure | Held-out result |
| --- | --- |
| ROC AUC | 0.7125 |
| Precision at the selected threshold | 13.61% |
| Recall at the selected threshold | 38.85% |
| Lines-of-code-only baseline ROC AUC | 0.7820 |

The roughly 0.1304 cutoff was selected using training-only validation. The lines-of-code baseline ranked files better on this evaluation. Calibration on arbitrary uploads has not been established. See the [evaluation JSON](backend/models/defect_model_v2_evaluation.json) and [training and dataset notes](backend/data/README.md).

To reproduce training, use the pinned LINE-DP archive listed in the dataset notes and run the trainer in a separate working copy. The script checks the archive before writing a model and evaluation report.

```powershell
curl.exe -fL "https://codeload.github.com/awsm-research/line-level-defect-prediction/zip/17a0f1c23218df9350983cf1193bc433cedaefe7" -o backend/data/line_dp_17a0f1c.zip
.\.venv\Scripts\python.exe -B backend\train_java_release_model.py
```

## Privacy and storage

Saved reviews are scoped to the signed-in account. SQLite stores the response and summary. Uploaded source text is omitted from saved snapshots, although a finding may quote a fragment. An opted-in Gemini review sends the file, filename and language to Google. Use synthetic examples or source you are authorized to share. Keep provider secrets, review databases and signing files private.

## Android and hosting

The Android APK opens the hosted workspace in a browser Custom Tab. A working network connection and browser are needed. Web updates normally appear when the workspace reloads. A launcher URL or native app change requires a signed APK update. [Download the current AWS APK](https://legacy-review-studio.3-111-239-73.sslip.io/downloads/Legacy-Review-Studio.apk) · [Android build instructions](android/README.md).

AWS is the primary workspace. Railway is the earlier backup deployment with its own stored data. Hosting and sign-in depend on provider availability. [Hosted configuration](DEPLOYMENT.md).

## Run the checks

```powershell
npm.cmd run lint
npm.cmd run build
Set-Location backend
..\.venv\Scripts\python.exe -B -m unittest discover -s tests -v
```

Real-scanner tests skip when the corresponding executables are missing. For a manual check, review one Java file and one Python file, then reopen an owned snapshot and verify the same review ID in the audit export.

## Research references

- Wattanakriengkrai et al. (2022), *Predicting Defective Lines Using a Model-Agnostic Technique*. Legacy Review Studio uses its file-level dataset. [IEEE paper](https://doi.org/10.1109/TSE.2020.3023177) · [Research artifact](https://github.com/awsm-research/line-level-defect-prediction).
- Lundberg and Lee (2017), *A Unified Approach to Interpreting Model Predictions*. [SHAP paper](https://papers.nips.cc/paper_files/paper/2017/hash/8a20a8621978632d76c43dfd28b67767-Abstract.html) · [LinearExplainer documentation](https://shap.readthedocs.io/en/latest/generated/shap.LinearExplainer.html).
