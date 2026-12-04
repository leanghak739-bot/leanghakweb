LEANGHAK CREATOR STUDIO
=======================

RUN ON WINDOWS 11
1. Extract the ZIP file to a folder, for example Desktop\LEANGHAK-CREATOR-STUDIO.
2. Open the folder in Visual Studio Code.
3. Install the VS Code extension named "Live Server" (one time only).
4. Right-click index.html and choose "Open with Live Server".
   Your browser should open the website.

IMPORTANT
- This is a front-end application. It does not need Node.js, Docker, or a database server.
- Data is saved in the current browser using localStorage.
- Do not clear browser site data if you want to keep your records.
- Enter TikTok, Facebook, and YouTube views separately in the video form. The app automatically adds them into one total and updates Dashboard and Analytics. Pasting a link alone cannot access private analytics.
- Kantumruy Pro loads from Google Fonts, so an internet connection is needed for that font.
- Use the browser's print dialog to print or save the Finance page as PDF.

PROJECT FILES
index.html             Main page structure
css/style.css          Layout, colors, responsive design
js/app.js              App startup and navigation
js/storage.js          Local browser data storage and helpers
js/dashboard.js        Dashboard metrics and summary
js/videos.js           Video records
js/calendar.js         Filming schedule
js/finance.js          Income and expenses
js/sponsors.js         Sponsor records
js/analytics.js        Reports and CSV export
