-- Seed data that is safe to load in every environment.
-- Cities (step 3), vrat rules (step 2) and the Top-50 mantras with verified YouTube ids (step 5)
-- arrive with their own build steps. Native-speaker review of the names below is still pending.

insert into public.deities (key, name_i18n) values
  ('surya',         '{"en":"Surya","hi":"सूर्य","kn":"ಸೂರ್ಯ","ta":"சூரியன்","te":"సూర్యుడు","mr":"सूर्य","sa":"सूर्यः"}'),
  ('shiva',         '{"en":"Shiva","hi":"शिव","kn":"ಶಿವ","ta":"சிவன்","te":"శివుడు","mr":"शिव","sa":"शिवः"}'),
  ('hanuman',       '{"en":"Hanuman","hi":"हनुमान","kn":"ಹನುಮಾನ್","ta":"அனுமன்","te":"హనుమాన్","mr":"हनुमान","sa":"हनुमान्"}'),
  ('devi',          '{"en":"Devi","hi":"देवी","kn":"ದೇವಿ","ta":"தேவி","te":"దేవి","mr":"देवी","sa":"देवी"}'),
  ('subrahmanya',   '{"en":"Subrahmanya (Kartikeya)","hi":"कार्तिकेय","kn":"ಸುಬ್ರಹ್ಮಣ್ಯ","ta":"முருகன்","te":"సుబ్రహ్మణ్యుడు","mr":"कार्तिकेय","sa":"सुब्रह्मण्यः"}'),
  ('ganesha',       '{"en":"Ganesha","hi":"गणेश","kn":"ಗಣೇಶ","ta":"விநாயகர்","te":"వినాయకుడు","mr":"गणपती","sa":"गणेशः"}'),
  ('vithala',       '{"en":"Vithala","hi":"विट्ठल","kn":"ವಿಠ್ಠಲ","ta":"விட்டலன்","te":"విఠలుడు","mr":"विठ्ठल","sa":"विठ्ठलः"}'),
  ('guru',          '{"en":"Guru","hi":"गुरु","kn":"ಗುರು","ta":"குரு","te":"గురువు","mr":"गुरु","sa":"गुरुः"}'),
  ('vishnu',        '{"en":"Vishnu","hi":"विष्णु","kn":"ವಿಷ್ಣು","ta":"விஷ்ணு","te":"విష్ణువు","mr":"विष्णू","sa":"विष्णुः"}'),
  ('dattatreya',    '{"en":"Dattatreya","hi":"दत्तात्रेय","kn":"ದತ್ತಾತ್ರೇಯ","ta":"தத்தாத்ரேயர்","te":"దత్తాత్రేయుడు","mr":"दत्तात्रेय","sa":"दत्तात्रेयः"}'),
  ('lakshmi',       '{"en":"Lakshmi","hi":"लक्ष्मी","kn":"ಲಕ್ಷ್ಮೀ","ta":"லட்சுமி","te":"లక్ష్మీ","mr":"लक्ष्मी","sa":"लक्ष्मीः"}'),
  ('shani',         '{"en":"Shani","hi":"शनि","kn":"ಶನಿ","ta":"சனி","te":"శని","mr":"शनी","sa":"शनिः"}'),
  ('venkateshwara', '{"en":"Venkateshwara","hi":"वेंकटेश्वर","kn":"ವೆಂಕಟೇಶ್ವರ","ta":"வெங்கடேசப் பெருமாள்","te":"వేంకటేశ్వరుడు","mr":"व्यंकटेश","sa":"वेङ्कटेश्वरः"}')
on conflict (key) do update set name_i18n = excluded.name_i18n;

-- Deity of the Day by weekday (0 = Sunday). mantra_id is linked once mantras are seeded.
insert into public.deity_of_day (weekday, deity_key, sort) values
  (0, 'surya', 0),
  (1, 'shiva', 0),
  (2, 'hanuman', 0), (2, 'devi', 1), (2, 'subrahmanya', 2),
  (3, 'ganesha', 0), (3, 'vithala', 1),
  (4, 'guru', 0), (4, 'vishnu', 1), (4, 'dattatreya', 2),
  (5, 'lakshmi', 0), (5, 'devi', 1),
  (6, 'shani', 0), (6, 'hanuman', 1), (6, 'venkateshwara', 2)
on conflict (weekday, deity_key) do update set sort = excluded.sort;
