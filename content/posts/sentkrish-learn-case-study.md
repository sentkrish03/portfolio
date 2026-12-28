---
title: "Case study: building Sentkrish Learn, a free study site"
date: 2026-12-28
category: Articles
summary: "How I built a site for exam practice and story-based language lessons with React and Firebase."
image: "/images/posts/learn-home.jpg"
tags: ["Case study", "React", "Firebase", "PMP"]
draft: false
---

[Sentkrish Learn](https://learn.sentkrish.com) is a free site I built for two kinds of learning: preparing for professional exams, and picking up a language through small stories.

# What it offers

- **Exam courses:** PMP, CAPM, PMI-ACP, Claude Architect and the Model Context Protocol (MCP).
- **Languages:** French and Tamil, told through fruit and dessert characters.
- **Accounts:** sign in with Google or email, and progress follows you between devices.

# The exam practice

The PMP course has 1,327 practice questions, each with an explanation, and 10 mock exams. The real exam is more than multiple choice, so the practice includes several question types, such as matching by drag and drop, choosing from a pull-down list, putting steps in order and picking a spot on a graphic.

![The PMP course page](/images/posts/learn-pmp.jpg)

# The languages

The language courses avoid drills for their own sake. In Tamil, you help run a café: greet customers, take orders and learn the words as you need them.

![The first Tamil lesson, set in a café](/images/posts/learn-tamil.jpg)

# How it is built

- **Front end:** React with Vite and Tailwind CSS.
- **Accounts and progress:** Firebase Authentication and Firestore, with access rules on the database.
- **Hosting:** Cloudflare Pages.
- **Quality:** automated tests run on the code.

I built it with help from an AI coding assistant.

# Design choices

- Suitable for all ages, with a simple, uncluttered layout.
- Works on phones and computers, in light or dark.
- Free to use.

PMI, PMP, CAPM and PMI-ACP are marks of the Project Management Institute. Claude is a mark of Anthropic. These courses are independent and not affiliated with or endorsed by either.
