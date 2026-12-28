# Raising Star Youth • రైజింగ్ స్టార్ యూత్

A Next.js App Router site with Tailwind CSS, Firebase Authentication, Supabase PostgREST and Storage. The seven public sections use hash links such as /#poster and /#gallery. Admin is at /#admin. The default art is an original generated Ganesh illustration. Replace the sample RSY emblem and artwork with your own in Settings.

## 1. Run the demo on Windows

1. Extract the ZIP. Open the extracted folder in VS Code. Open Terminal → New Terminal.
2. Install Node.js 24 LTS if needed. Restart VS Code after installing.
3. Run **npm.cmd install** with internet access, then **npm.cmd run dev**.
4. Visit http://localhost:3000. With no environment variables the site displays labelled examples, including illustrative dates. No sample donors, members or events are inserted into your database.
 
## Deployment and admin setup

Follow the [Vercel deployment guide](DEPLOYMENT.md) for Firebase sign-in, Supabase setup, environment variables and production checks.

## Managing content
- Open /#admin via the footer. Sign in and set the logo, banner, festival dates, venue, phone and email. Use the actual dates confirmed by your committee. The timer ends at midnight India time on opening day. Event times are also India time.
- Use the dropdown to add content. Supply Telugu translations where possible. Missing translations fall back to English. Admin forms are in English. For a video paste a YouTube watch, Shorts or share URL. Use embeddable public or unlisted videos. Maps default to a venue search.
- Select each donor checkbox only with permission. Both off hides the whole entry. Donor names are searchable only when published. Never enter confidential details in public content or uploaded images.
- Each poster template has a color, frame shape and optional Ganesh image. Keep at least three templates. If all are removed the three built-in designs return. The gallery of Ganesh images feeds the visitor's image selector. The settings image is the default banner and poster image. Square images and square logos with transparent margins work best.
- Sign out after editing. Reload or sign in again when the token expires. Returning visitors can refresh for the latest data. Visitor photos are drawn locally on canvas and never sent to the server.

## Live acceptance checklist

- Open a private window. Confirm sample mode is gone. Confirm admin access requires credentials. Check an unapproved test account cannot open the panel. Try Forgot password, set a new password, then log in again.
- Add four temporary donors with both, neither and each single consent flag. Verify the public supporters response contains only allowed values. With the publishable key alone, direct reads of donors and writes to settings must fail. Remove temporary records.
- Upload a logo, reload Home and download both poster sizes. Check the same logo appears. Change it again. Add, edit and delete a gallery image. Confirm cancellation preserves the record. Check the festival bucket for unused files after failed saves or interrupted uploads. Public image links may remain cached after deletion.
- Test a YouTube video, event map, Telugu greeting, long name, photo crop, PNG download and native share on a real phone over HTTPS. When file sharing is unavailable the app offers a download instead.
- Run node tests/server.mjs from the project root for mocked server authorization checks. This does not exercise a real Supabase project.


