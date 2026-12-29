# Photo finder: connecting it to Google

Do this once, on a computer, in the Google account that holds the wedding folders.

1. Open https://script.google.com and press **New project**.
2. Delete what is there, paste everything from `photo-finder.gs`, and press save.
3. On the left, next to **Services**, press **+**, choose **Drive API**, press **Add**. If the **+** does nothing: **Project Settings** (gear) → tick **Show "appsscript.json" manifest file in editor**, go back to the editor, open `appsscript.json`, replace everything in it with this folder's `appsscript.json`, and save.
4. At the top choose **setup**, press **Run**, and allow it. Google says the app isn't verified because you wrote it yourself: press **Advanced**, then **Go to (project name)**.
5. The log shows your **private setup link**. Save it somewhere safe and don't share it.
6. Press **Deploy → New deployment → Web app**. Set **Execute as: Me** and **Who has access: Anyone**, then **Deploy**.
7. Copy the **web app link** (it ends in `/exec`). Paste it in the website's `/admin` → **Website text** → **Photo finder**, press **Publish**, then in Netlify press **Deploys → Trigger deploy**.

After changing the script: **Deploy → Manage deployments → Edit → New version**. A new deployment would change the link.

## Each wedding

1. Open the private setup link once on each computer you use. It connects that computer.
2. Go to `/admin` → **Photo albums**, make the album, and drop the photos in, or paste a Drive folder link.
3. Press **Copy family link** or **Send on WhatsApp**. Leave the Drive folder on **Restricted**.

When the album closes, its face codes and likes are deleted. The photos stay in Drive.

## Updating the script

Paste the new `photo-finder.gs` over the old one and save. Then **Deploy → Manage deployments → pencil → Version: New version → Deploy**. The link stays the same, and albums don't need scanning again.
