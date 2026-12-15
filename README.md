# Darasa Daily Compass

Build a full Arabic RTL web app called StudyFlow - Knowunity Style Study Plans.



MAIN IDEA: Like Knowunity Study Plans. User creates a Study Plan and the app builds a day-by-day plan until exam date.



STEP 1 - CREATE PLAN (Onboarding for plan):

Form with:

- Subject: Arabic, Physics, Biology, Chemistry, Math, English, History

- Exam Date: date picker

- Target Grade: A+ / A / B / Just Pass

- Topics: user adds topics list, e.g. [النحو, البلاغة, التعبير] with checkboxes

- Upload Material: PDF upload, image upload, paste text, YouTube link

- Button: Generate My Plan



STEP 2 - PLAN DASHBOARD:

Show plan as vertical timeline:

- Plan header: Subject, Exam in X days countdown, Readiness % ring, Progress bar

- Sessions list: Session 1 - Today, Session 2 - Tomorrow...

Each session card shows:

- Day + Date

- Topic name

- Type: Revision / Flashcards / Quiz / Mock Exam

- Status: Locked / In Progress / Done

- Duration: 25 min

- XP reward



User can only open next session after finishing previous one. Locked sessions show lock icon.



STEP 3 - INSIDE A SESSION:

Session opens in 4 steps:

1. Revision Page: short summary of topic in Arabic, with key points, simple examples. Buttons: All Clear / Explain Again

2. Flashcards: flip cards, 5-8 cards per session, with Know / Don't Know buttons

3. Quiz: 5 MCQs, instant feedback, if wrong show explanation. At end show score.

4. Knowledge Check: final check - choose Quiz again OR Explain Out Loud (user records voice, app shows checklist)

After finishing: Confetti + XP + Session marked Done + Next session unlocked



STEP 4 - MOCK EXAM + READINESS:

At end of plan: Mock Exam page with 10 questions, timer 20 min, then result page:

- Score /10

- Readiness %: 0-100%

- Weak topics list

- Button: Revise My Mistakes - shows wrong answers with correct explanation

- Button: Retake



STEP 5 - EXTRA FEATURES:

- Dashboard with: Streak, Total XP, Level, Study Heatmap

- Library: All my plans, Past plans

- AI Tutor Chat: floating button, answers in Arabic Egyptian dialect, can explain any topic from the plan

- Gamification: Energy system, Stars (1-3 stars per quiz), Badges



DESIGN:

- Arabic RTL, font Tajawal

- Knowunity style: Clean, white background, purple + indigo gradient, rounded 20px cards, friendly, for students

- Mobile responsive, works on phone

- Dark mode toggle

- All data saved in localStorage



Build it as one single HTML file with Tailwind CSS, no backend needed.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://darasa-daily-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/929bb0e7-5bfb-4382-84e0-8bb2d631e57c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
