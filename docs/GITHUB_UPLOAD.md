# Uploading Incidexa to GitHub (Windows + VS Code)

The assessment asks for a **public** GitHub repository that contains the README, and for you to share the link within 72 hours of the email.

## Before you upload (checklist)
- [ ] `npm test` passes on your computer, and you ran the manual checklist in `docs/TESTING.md` against your Atlas database.
- [ ] You did **at least 3 real Code0 activities** and wrote them in `docs/CODE0_LOG.md` and in the README table.
- [ ] Screenshots are saved in `docs/screenshots/` (see the README there).
- [ ] `server/.env` exists on your computer but is **not** going to GitHub (it is listed in `.gitignore`).
- [ ] No password or connection string appears anywhere in the code or README.

## 1. Install Git and sign in
Install Git from https://git-scm.com, then in the VS Code terminal:
```powershell
git --version
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## 2. Create an empty repository on GitHub
1. Go to https://github.com/new
2. Repository name: for example `incidexa` (the folder on your computer can stay `OpsTrack`).
3. Choose **Public**.
4. Do **not** tick "Add a README" or ".gitignore" (the project already has them).
5. Click **Create repository** and copy the repository URL.

## 3. Upload the project
In the VS Code terminal, inside the `OpsTrack` folder:
```powershell
git init
git add .
git status
```
Read the list from `git status`. You must **not** see `.env` (only `.env.example`) and must **not** see `node_modules`. If you do, stop and check `.gitignore`.

```powershell
git commit -m "Incidexa: incident management and postmortem platform"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```
GitHub may open a browser window to sign in the first time.

(Alternative: in VS Code open **Source Control**, click **Initialize Repository**, write a commit message, **Commit**, then **Publish Branch**.)

## 4. Check it on GitHub
- The README shows with the screenshots.
- There is **no** `.env` file and no `node_modules`.
- The repository is public (open the link in a private browser window).

## 5. If you accidentally committed a secret
Change the database user's password in Atlas **immediately** (deleting the file from Git is not enough, because the old version stays in the history). Then remove the file and commit again.

## 6. Submit
Reply to the email from Frigga Cloud Labs with the repository link (and a demo video link if you made one) before the 72-hour deadline.

## Useful later
```powershell
git add .
git commit -m "Describe your change"
git push
```
Commit after each Code0 activity so your history shows how the work progressed.
