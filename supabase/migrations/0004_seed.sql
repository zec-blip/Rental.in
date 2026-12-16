-- 0004_seed.sql: 12 Stations + 18 Games Seed Data

insert into public.stations (name, type, console, capacity, price_per_hour, grid_x, grid_y, grid_w, grid_h) values
  ('PS4 Kosi-1', 'reguler', 'PS4', 4, 8000, 1, 3, 4, 3),
  ('PS4 Kosi-2', 'reguler', 'PS4', 4, 8000, 6, 3, 4, 3),
  ('PS5 Kosi-3', 'reguler', 'PS5', 4, 10000, 11, 3, 4, 3),
  ('PS5 Kosi-4', 'reguler', 'PS5', 4, 10000, 16, 3, 4, 3),
  ('PS5 Kosi-5', 'reguler', 'PS5', 4, 10000, 1, 7, 4, 3),
  ('PS5 Kosi-6', 'reguler', 'PS5', 4, 10000, 6, 7, 4, 3),
  ('VIP Kosi-A', 'vip', 'PS5', 6, 18000, 12, 7, 5, 4),
  ('VIP Kosi-B', 'vip', 'PS5', 6, 18000, 18, 7, 5, 4),
  ('Meja Board 1', 'board', null, 4, 15000, 1, 11, 4, 4),
  ('Meja Board 2', 'board', null, 6, 15000, 6, 11, 4, 4),
  ('Meja Board 3', 'board', null, 6, 15000, 11, 11, 4, 4),
  ('Meja Board 4', 'board', null, 8, 18000, 16, 11, 5, 4)
on conflict do nothing;

insert into public.games (slug, title, platform, genre, players_min, players_max, duration_min, age_rating, cover_url, blurb, accent) values
  ('fc-26', 'EA Sports FC 26', 'PS5', ARRAY['Sports','Versus'], 1, 4, 30, '3+', '/covers/fc26.svg', 'Duel bola paling rame buat mabar 2v2 atau turnamen kos.', '#19B5A5'),
  ('tekken-8', 'Tekken 8', 'PS5', ARRAY['Fighting','Versus'], 1, 2, 20, '12+', '/covers/tekken8.svg', 'Adu kombo cepat ronde demi ronde bareng teman sebelah.', '#FF5A3C'),
  ('it-takes-two', 'It Takes Two', 'PS5', ARRAY['Co-op','Adventure'], 2, 2, 90, '12+', '/covers/ittakestwo.svg', 'Petualangan co-op wajib kompak berdua dari awal sampai tamat.', '#FFC93C'),
  ('overcooked-2', 'Overcooked! All You Can Eat', 'PS4', ARRAY['Party','Co-op'], 1, 4, 40, '3+', '/covers/overcooked.svg', 'Dapur kacau yang bikin satu meja teriak bareng.', '#FF8FB8'),
  ('mortal-kombat-1', 'Mortal Kombat 1', 'PS5', ARRAY['Fighting','Versus'], 1, 2, 20, '18+', '/covers/mk1.svg', 'Pertarungan klasik penuh jurus pamungkas.', '#3B4BDB'),
  ('ctr-nitro', 'Crash Team Racing Nitro-Fueled', 'PS4', ARRAY['Racing','Party'], 1, 4, 35, '3+', '/covers/ctr.svg', 'Balapan kart penuh jebakan roket buat 4 pemain.', '#FF5A3C'),
  ('ufc-5', 'EA Sports UFC 5', 'PS5', ARRAY['Sports','Fighting'], 1, 2, 25, '16+', '/covers/ufc5.svg', 'Duel oktagon realistis satu lawan satu.', '#1D1A2F'),
  ('nba-2k26', 'NBA 2K26', 'PS5', ARRAY['Sports','Versus'], 1, 4, 40, '3+', '/covers/nba2k.svg', 'Main cepat 2v2 atau 3-point contest bareng.', '#3B4BDB'),
  ('astro-bot', 'Astro Bot', 'PS5', ARRAY['Platformer','Solo'], 1, 1, 60, '7+', '/covers/astro.svg', 'Platformer ceria penuh rahasia dan getar stik DualSense.', '#19B5A5'),
  ('pes-2021', 'eFootball PES Classic', 'PS4', ARRAY['Sports','Versus'], 1, 4, 30, '3+', '/covers/pes.svg', 'Favorit klasik rental kampus yang selalu ramai.', '#19B5A5'),
  ('catan', 'Catan', 'BOARD', ARRAY['Strategy','Trading'], 3, 4, 75, '10+', '/covers/catan.svg', 'Bangun jalan dan tukar sumber daya sebelum pulau penuh.', '#FF5A3C'),
  ('uno-stacko', 'UNO No Mercy & Stacko', 'BOARD', ARRAY['Party','Card'], 2, 8, 25, '7+', '/covers/uno.svg', 'Kartu +10 dan menara balok yang bikin deg-degan.', '#FFC93C'),
  ('monopoly-deal', 'Monopoly Deal & Classic', 'BOARD', ARRAY['Strategy','Party'], 2, 6, 45, '8+', '/covers/monopoly.svg', 'Kumpulkan set properti dan tagih sewa tanpa ampun.', '#19B5A5'),
  ('codenames', 'Codenames', 'BOARD', ARRAY['Party','Word'], 4, 8, 30, '10+', '/covers/codenames.svg', 'Tebak kata rahasia tim lewat satu petunjuk jitu.', '#3B4BDB'),
  ('exploding-kittens', 'Exploding Kittens', 'BOARD', ARRAY['Party','Card'], 2, 5, 20, '7+', '/covers/kittens.svg', 'Tarik kartu dan hindari kucing meledak dengan kartu defuse.', '#FF8FB8'),
  ('werewolf', 'Ultimate Werewolf', 'BOARD', ARRAY['Social Deduction','Party'], 5, 8, 40, '10+', '/covers/werewolf.svg', 'Cari siapa serigala di antara teman satu meja.', '#1D1A2F'),
  ('jenga-giant', 'Jenga Kayu Raksasa', 'BOARD', ARRAY['Dexterity','Party'], 2, 6, 20, '6+', '/covers/jenga.svg', 'Tarik balok pelan-pelan jangan sampai menara roboh.', '#FFC93C'),
  ('splendor', 'Splendor', 'BOARD', ARRAY['Strategy','Card'], 2, 4, 40, '10+', '/covers/splendor.svg', 'Kumpulkan permata dan bangun jaringan bangsawan.', '#3B4BDB')
on conflict (slug) do nothing;
