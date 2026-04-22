# How to Push to GitLab and Deploy to Azure Static Web Apps
## Complete Step-by-Step Guide

---

## Overview of the Flow

```
Your laptop → git push → GitLab → GitLab CI/CD → Azure Static Web Apps
```

When you push code to the `main` branch on GitLab, the pipeline automatically:
1. Installs npm packages
2. Builds the React app (`npm run build` → `dist/` folder)
3. Deploys the `dist/` folder to Azure Static Web Apps

---

## Part 1 — One-Time Setup

### Step 1.1 — Create the GitLab repository

1. Go to https://gitlab.com → Sign in
2. Click **New project** → **Create blank project**
3. Project name: `demos-azure-portal`
4. Visibility: Private
5. Uncheck "Initialize repository with a README"
6. Click **Create project**
7. Note your repository URL, e.g.: `https://gitlab.com/your-org/demos-azure-portal.git`

### Step 1.2 — Get the Azure Static Web Apps deployment token

1. Go to Azure Portal → Static Web Apps → your app
2. Click **Manage deployment token** (in the Overview section)
3. Copy the token (it's a long string)
4. Keep it safe — you'll use it in Step 1.4

### Step 1.3 — Add your GitLab CI/CD variables

1. In your GitLab project → **Settings** → **CI/CD**
2. Expand **Variables** → **Add variable**
3. Add each of these (check "Mask variable" for secrets):

| Variable | Value | Masked? |
|---|---|---|
| `AZURE_STATIC_WEB_APPS_API_TOKEN` | (paste from Step 1.2) | ✅ Yes |
| `VITE_ADMIN_API_URL` | `https://your-admin-func.azurewebsites.net/api` | No |
| `VITE_AZURE_API_URL` | `https://your-user-func.azurewebsites.net/api` | No |
| `VITE_KEYCLOAK_URL` | `https://your-keycloak.example.com` | No |
| `VITE_KEYCLOAK_REALM` | `demos` | No |
| `VITE_KEYCLOAK_CLIENT_ID` | `demos-frontend` | No |
| `VITE_ADMIN_EMAILS` | `santosh.l@cloudthat.com` | No |
| `AZURE_SWA_HOSTNAME` | `your-app.azurestaticapps.net` | No |

### Step 1.4 — Update Keycloak redirect URIs

In Keycloak admin console → Clients → `demos-frontend` → Settings

Add to Valid Redirect URIs:
```
https://your-app.azurestaticapps.net/*
```
Add to Web Origins:
```
https://your-app.azurestaticapps.net
```
Click Save.

---

## Part 2 — Push the Frontend Code to GitLab

### Step 2.1 — Set up git in the frontend folder (first time only)

Open a terminal and go to the frontend folder:
```bash
cd frontend-full   # or wherever your frontend code is
```

Initialize git and connect to GitLab:
```bash
git init
git remote add origin https://gitlab.com/your-org/demos-azure-portal.git
```

### Step 2.2 — Create a .gitignore

Make sure these are in `.gitignore` (create it if it doesn't exist):
```
node_modules/
dist/
.env
.env.local
*.log
```

### Step 2.3 — Add, commit, and push

```bash
git add .
git commit -m "feat: initial commit — Azure portal with Keycloak auth"
git branch -M main
git push -u origin main
```

If asked for credentials, use your GitLab username and a Personal Access Token
(Settings → Access Tokens → create one with `read_repository` + `write_repository`).

### Step 2.4 — Watch the pipeline run

1. Go to your GitLab project → **CI/CD** → **Pipelines**
2. You should see a pipeline running with 2 stages: `build` and `deploy`
3. Click the pipeline to see live logs
4. Wait for both stages to show green ✅

Total time: about 2-3 minutes.

---

## Part 3 — Every Subsequent Deployment

After the first setup, deploying any change is just:

```bash
git add .
git commit -m "feat: description of your change"
git push
```

GitLab CI/CD runs automatically and deploys to Azure. That's it.

---

## Part 4 — Verify the Deployed App

After the pipeline succeeds:

1. Open `https://your-app.azurestaticapps.net`
2. ✅ Dashboard loads with project cards
3. ✅ Sidebar shows "BFSI/FSI/FinTech" and "Manufacturing & Energy"
4. ✅ Clicking "KNOW MORE" opens the project detail page
5. ✅ On detail page, clicking "Try it for Free" without login → Keycloak login page appears
6. ✅ After login, "Try it for Free" navigates to the project
7. ✅ Top-right "Login" button works

---

## Part 5 — Alternative: GitHub Actions (if you use GitHub instead of GitLab)

If you prefer GitHub, use the `.github/workflows/` file that already exists in the project.
Just push to GitHub instead of GitLab and add these repository secrets:
- `AZURE_STATIC_WEB_APPS_API_TOKEN_...` (from Azure portal)
- `VITE_AZURE_API_URL`
- `VITE_ADMIN_API_URL`
- `VITE_KEYCLOAK_URL`
- `VITE_KEYCLOAK_REALM`
- `VITE_KEYCLOAK_CLIENT_ID`
- `VITE_ADMIN_EMAILS`

---

## Troubleshooting

**Pipeline fails at "build" stage:**
- Check that `npm run build` works locally
- The error message in GitLab CI logs will tell you exactly which file failed

**Pipeline fails at "deploy" stage:**
- `AZURE_STATIC_WEB_APPS_API_TOKEN` is wrong or expired
  → Get a fresh token from Azure Portal → Static Web Apps → Manage deployment token

**App deploys but login doesn't work:**
- Check `VITE_KEYCLOAK_URL` is set correctly in GitLab CI variables
- Make sure Keycloak redirect URIs include your SWA URL

**Projects not loading:**
- Check `VITE_AZURE_API_URL` points to your deployed user Function App
- Try opening `https://your-user-func.azurewebsites.net/api/user/projects` in browser
  → should return JSON with projects

**"Try it for Free" redirects to login but login loop never ends:**
- Make sure `public/silent-check-sso.html` exists in the dist
- Make sure Keycloak client Web Origins includes your SWA URL
