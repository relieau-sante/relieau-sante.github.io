# The website of Relieau Santé

GitHub builds https://relieau-sante.github.io from this repository. If you have a question or find a mistake, please [write to the founders](https://relieau-sante.github.io/en/support.html#contact).

This page is a guide for the people who keep the website up to date. A change appears online one to two minutes after you save it. To save, you need a GitHub account that may change this repository.

## Change words

Open **https://relieau-sante.github.io/edit/**, click a text and type the new words in English and French. When you save, the page leads you to the right file here and tells you what to do.

You can also change the files directly. Click a link below, change the words under `en:` and `fr:` and click “Commit changes”.

| Page | File |
|---|---|
| Home | [home.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/home.yml) |
| How it works | [how-it-works.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/how-it-works.yml) |
| Evidence | [evidence.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/evidence.yml) |
| The pilot | [pilot.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/pilot.yml) |
| About | [about-us.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/about-us.yml) |
| Blog | [blog.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/blog.yml) |
| Support us | [support-us.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/support-us.yml) |
| Sources | [sources.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/sources.yml) |
| Menu, foot of the page, notices | [every-page.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/every-page.yml) |
| Booking link, e-mail address | [settings.yml](https://github.com/relieau-sante/relieau-sante.github.io/edit/main/texts/settings.yml) |

Do not change the files in the folders `en` and `fr`. They only say which layout each page uses.

## Write a post for the blog

Open the [edit page](https://relieau-sante.github.io/edit/) and click “Write a post for the blog”. You can write in English, in French or in both. The page shows the post while you write. When you save, it leads you through the steps.

- “Choose a photo” makes a small copy without the place where the photo was taken. Please show no patients, and other people only if they have agreed.
- The date of a post is a link. Copy it to share this post.
- The three latest posts are open on the page, the older ones are folded.
- To take a post off the website, click it on the edit page and untick “Show this on the website”. Everybody can still read it here on GitHub.
- The word “Blog” leaves the menu when no post is shown.

## Add or replace something

| What | How |
|---|---|
| Advisers, a new section | On the [edit page](https://relieau-sante.github.io/edit/), choose it under “More to change” and tick “Show this on the website” |
| A portrait | On the edit page, open About, click the name of the person and then “Choose a photo” |
| A brief for download | Change the Word file in the folder [briefs](https://github.com/relieau-sante/relieau-sante.github.io/tree/main/briefs) and save it as a PDF with the same name. [Upload the PDF](https://github.com/relieau-sante/relieau-sante.github.io/upload/main/assets/docs), then the [Word file](https://github.com/relieau-sante/relieau-sante.github.io/upload/main/briefs). The size in KB stands in support-us.yml |
| A source | Add it in sources.yml and give it a short id. `[[id]]` in a text becomes its number |
| A page | See below |

## What to change when

| When | What |
|---|---|
| There is news | A post for the blog. A few a year are enough |
| A hospital, a partner or a fiscal sponsor signs | “Where we are” on Home, “A proposed timeline” on The pilot, “Roles still open” on About, the introduction and the notice under “Funding” on Support us |
| Enrolment opens | The notice at the top of Home and the text at the foot of every page |
| The design is final | The notice about the plans in every-page.yml |
| The trial in Bangladesh has results. It is due to end in December 2027 | “A trial under way” on Evidence |
| Twice a year | Open the links on the page Sources and correct the ones that have moved |

## If something goes wrong

**The change does not appear.** Click “Check the files on GitHub” on the [edit page](https://relieau-sante.github.io/edit/). It shows the line with the mistake. Until you correct it, the website stays as it was. GitHub also sends you an e-mail.

**You want an earlier version back.** Open the [list of all changes](https://github.com/relieau-sante/relieau-sante.github.io/commits/main), choose the last good one and click “Browse files”. Open the file there, copy its text and paste it into the current file.

**GitHub asks you to make a fork.** You are signed in with an account that may not change this repository. An owner of the organisation can invite you under Settings, Collaborators and teams.

## Add a page

[Create a file](https://github.com/relieau-sante/relieau-sante.github.io/new/main/en?filename=new-page.md) in the folder `en` and paste this. A second file in the folder `fr` holds the French page, with `lang: fr`.

```
---
layout: own
lang: en
title: The title
introduction: One sentence under the title.
other_language: nouvelle-page.html
---
The first paragraph. Leave an empty line between paragraphs.

## A heading

- A point
- A [link](https://www.example.org)
```

The page gets the design of the website and a link at the foot of every page.

## For developers

The website uses [Jekyll](https://jekyllrb.com) in the version that GitHub Pages runs. There is no other build step.

| Folder | Content |
|---|---|
| `texts` | All words and numbers, English and French together |
| `_layouts`, `_includes` | The pages and their parts. `_includes/art` holds the drawings |
| `assets` | Style, script, fonts, pictures and the PDF files |
| `edit` | The edit page. It sends nothing. People paste the new text on GitHub under their own account |

- After a change to `assets/css` or `assets/js`, raise `version` in `_config.yml`, so that browsers load the new file.
- Browsers load files of this website and nothing else. The rules stand in `_includes/policy.html`. A script inside a page only runs if its code is listed there.
- Posts are drawn in two places, by `_includes/post.html` for the website and by `edit/edit.js` for the edit page. Change both together. `en/feed.xml` and `fr/feed.xml` offer the posts to news readers.
- The pictures for shared links in `assets/img/share` show the titles of the pages. Draw them again after a change to a title.
- The address of the website comes from the names of the organisation and of this repository. Keep both names.
- For a domain of your own, change `url` in `_config.yml`.
- The colours are the two blues of the logo and pale steps of them. They stand at the top of `assets/css/site.css`.

© 2026 Relieau Santé. All rights reserved. Map data from Natural Earth. Fonts under the SIL Open Font License.
