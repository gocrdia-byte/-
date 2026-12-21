-- Додає поле «Адреса» до таблиці контактів. Виконати один раз у SQL Editor (Supabase).
alter table public.contacts add column if not exists address text not null default '';
