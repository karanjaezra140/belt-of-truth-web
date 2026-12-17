# Adding content with Sanity Studio

Open `/studio` on the website and sign in with your Sanity account. While running it on your computer, that is http://localhost:3000/studio.

Press **Publish** when you finish. Until then, only you can see the change. It appears on the website within a minute or two.

## Notifications

**Notifications**, then the **+** button.

| Box | What to write |
| --- | --- |
| Title | Short, for example "Youth camp registration is open" |
| Message | The details: date, place, cost, who to call |
| Emoji | Shown when there is no photo |
| Photo | Optional. Replaces the emoji |
| Link | Optional. `/shop` for a page on this site, or a full `https://` address |
| Show from | Leave it as it is to show now, or choose a later time |
| Remove after | Useful for events. It disappears by itself |

The newest two appear on the home page. All of them are behind the bell at the top and on the Notifications page. A gold number on the bell counts what a visitor has not seen yet.

These notifications appear on the website. They do not send a text, an email or a pop-up to anyone's phone.

## Daily devotion

The website already has 31 devotions with scripture, one for each day, and starts again after the last one. You do not have to do anything.

To use your own for a day: **Daily Devotions**, then **+**. Choose the day, then add the title, scripture, where it is found, the devotion and a prayer. You can write many days ahead. Days you leave out show a built-in one.

The day changes at midnight, Kenyan time.

The 31 built-in devotions are in `lib/devotions.ts`. Their scriptures are from the King James Version.

## Team

**Team**, then **+**. Add the name, choose the position, add a photo and, if you like, a few words about the person.

These positions always show, with an emoji until you add someone:

1. Founder
2. Co-Founder
3. Chairperson of the Committee
4. Secretary
5. Treasurer
6. IT Officer
7. Brand and Marketing Manager

The founder's name and photo come from **Site Settings** unless you add a founder here. You can also add people as Committee Member, Mentor or Volunteer. They appear after the leaders.

Use an upright photo at least 800 pixels wide, with the face near the top. To change the names of positions, edit `lib/team.ts`.

## Photos that show an emoji

A dark blue box with an emoji means no photo has been added yet. Open the item in the Studio and upload one:

| Where you see the emoji | Where to add the photo |
| --- | --- |
| What we talk about (home page) | Website Content, Focus Areas |
| Programs page | Website Content, Programs |
| Books page | Books, or Website Content, Free Resources |
| Shop | Shop Products |
| Team page | Team |

The old Mental Health photo is hidden because it was too small and looked blurry. To show a new one, open Focus Areas, then Mental Health, and replace the image. Use photos at least 1200 pixels wide.

## WhatsApp and social media

The floating WhatsApp button uses +254 142 699579. To change it, enter another number in **Website Content**, **Site Settings**. The Facebook, Instagram, YouTube, TikTok and LinkedIn addresses are in `lib/site-config.ts`.

## To remove something

Open it, press the small arrow next to **Publish**, then **Unpublish** to hide it or **Delete** to remove it.