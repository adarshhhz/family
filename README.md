# Family – Forever Together 🌳

Odakkath Family — a family tree website for Rajan's family (centred on Rajan, with his parents Kunjikannan and Lakshmi Kutty and his sisters): an illustrated 3D tree view, a clean 2D view, and a profile card for each person.

**Sign in**
- **Admin (Adarsh):** open `/admin` on the site (e.g. `your-site.vercel.app/admin`) and enter the PIN (default **2580**, so change it in Settings). Only the admin sees Edit, ✎ and **＋ Add Member**.
- **Everyone else:** enters their name and details (relation, phone, email) and can view the tree, memories and chat.

**Adding members & sharing changes**
Members you add or edit are saved in your browser. To show them to everyone:
1. Settings → **Export family.json**
2. On GitHub: **Add file → Upload files**, upload `family.json` to the main folder, then commit.
Every visitor will then see the updated tree.

> Note: this is a static site with no server, so the PIN only keeps casual visitors out of the edit buttons. It isn't real security, so don't put private data here.

**Features**
- 3D tree scene (night sky, lanterns, fireflies) with mouse-tilt parallax, plus a 2D view
- Click any person to see their profile; edit profiles (saved in your browser)
- Search box (press `/`) that highlights and jumps to members
- Memories with lightbox, full family timeline, gallery, family chat, calendar of birthdays and remembrance days, settings
- Works on desktop and mobile

**Run it:** open `index.html` in a browser. No build step needed.

**Publish with GitHub Pages:** Settings → Pages → Source: *Deploy from a branch* → Branch `main` / root → Save.
The site will be at `https://adarshhhz.github.io/Family/`.

**Edit the starting family in code:** change `BASE_FAMILY` and `MEMORIES` (and bump `dataVersion` in `CONFIG`) at the top of `script.js` (a `family.json` in the repo overrides `BASE_FAMILY`).
