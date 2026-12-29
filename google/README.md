# Photo finder: connecting it to Google

Do this once, on a computer, in the Google account that holds the wedding folders.

1. Open https://script.google.com and press **New project**.
2. Delete what is there, paste everything from `photo-finder.gs`, and press save.
3. On the left, next to **Services**, press **+**, choose **Drive API**, press **Add**.
4. At the top choose **setup**, press **Run**, and allow it. Google says the app isn't verified because you wrote it yourself: press **Advanced**, then **Go to (project name)**.
5. The log shows your **private setup link**. Save it somewhere safe and don't share it.
6. Press **Deploy → New deployment → Web app**. Set **Execute as: Me** and **Who has access: Anyone**, then **Deploy**.
7. Copy the **web app link** (it ends in `/exec`). Paste it in the website's `/admin` → **Website text** → **Photo finder**, press **Publish**, then in Netlify press **Deploys → Trigger deploy**.

After changing the script: **Deploy → Manage deployments → Edit → New version**. A new deployment would change the link.

## Each wedding

Open the private setup link, add the couple, their Drive folder link and a closing date, and keep the page open while it scans. Send guests the link it gives you. Leave the Drive folder on **Restricted**.
