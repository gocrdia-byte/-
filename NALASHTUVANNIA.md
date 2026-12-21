# Запуск
1. Створіть проєкт на supabase.com. SQL Editor → вставте `supabase/schema.sql` → Run.
2. Authentication → Providers → Email: вимкніть Confirm email (доступ однаково схвалює адміністратор).
3. Впишіть URL і anon key у `www/config.js` та `admin/config.js`.
4. Edge Functions → створіть `admin-users` і вставте код з `supabase/functions/admin-users/index.ts`.
5. Розмістіть папку `admin` на будь-якому статичному хостингу (Netlify, Cloudflare Pages, GitHub Pages).
6. Зареєструйтеся в панелі, потім у SQL Editor виконайте команду з кінця `schema.sql`.
7. У кожному розділі натисніть «Імпорт з Google Таблиці» і перевірте кількість рядків.
8. Зберіть і випустіть нову версію додатку. Після неї дані оновлюються без релізів.
