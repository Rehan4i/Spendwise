# SpendWise AI (browser storage version, no Supabase)

Data aapke browser ke localStorage mein save hota hai. Login nahi hai.
Alag browser, alag device ya alag website link par data alag hoga. Settings page se backup download karte raho.

## VS Code mein chalao
    npm install
    npm run dev

## GitHub par daalo
    git init
    git add .
    git commit -m "SpendWise AI"
    git branch -M main
    git remote add origin https://github.com/YOUR-USERNAME/spendwise.git
    git push -u origin main

## Netlify par live karo
app.netlify.com -> Add new site -> Import an existing project -> GitHub -> repo chuno -> Deploy.
(Build command `npm run build` aur publish folder `dist` netlify.toml mein pehle se likhe hain.)
