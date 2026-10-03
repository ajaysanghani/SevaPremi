-- =============================================================================
-- P2.0 finish-out: evergreen Mental Health Helplines crisis page
--
-- Closes §14.2 launch-traction item #4 (declared crisis_events page) AND
-- gives Lighthouse CI a real /crisis/<slug> URL to test (closes #5).
--
-- Why evergreen, not ephemeral: a permanent helpline reference is
-- genuinely useful — these helplines (iCall, AASRA, Childline, NCW) are
-- always-on national resources from blueprint-02 §7. Seeding it as
-- closed_at = NULL gives us:
--   - a real published URL Lighthouse can test on every preview,
--   - a safety-net page anyone in distress lands on whether a specific
--     crisis is declared or not,
--   - a worked example of the crisis page tone for editorial future ref.
--
-- Branch: p2.0/finishout-lighthouse-crisis
-- Slot:   20260510000040
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
--
-- Plan: .claude/plans/p2.0-finishout.md  PR 6.
-- Idempotent on slug — re-applying refreshes copy + helplines.
-- =============================================================================

insert into public.crisis_events (
  slug,
  title_i18n,
  body_md_i18n,
  helplines_jsonb,
  on_shift_editor_id,
  on_shift_editor_name,
  declared_by,
  category,
  locality_id,
  off_ramp_md_i18n
) values (
  'mental-health-helplines-india',
  jsonb_build_object(
    'en', 'Mental Health Helplines, India',
    'hi', 'मानसिक स्वास्थ्य हेल्पलाइन, भारत'
  ),
  jsonb_build_object(
    'en', E'If you or someone you know is in distress, please reach out to one of the trained counsellors below. These services are free, confidential, and operated by qualified mental health professionals.\n\nYou are not alone. Talking helps.',
    'hi', E'यदि आप या आपके परिचित कोई व्यक्ति परेशानी में है, तो कृपया नीचे दिए गए प्रशिक्षित परामर्शदाताओं में से किसी एक से संपर्क करें। ये सेवाएँ निःशुल्क, गोपनीय हैं और योग्य मानसिक स्वास्थ्य पेशेवरों द्वारा संचालित हैं।\n\nआप अकेले नहीं हैं। बात करने से मदद मिलती है।'
  ),
  -- Anchor numbers from blueprint-02 §7
  jsonb_build_array(
    jsonb_build_object(
      'name',  'iCall',
      'phone', '9152987821',
      'hours', 'Mon–Sat, 8am–10pm IST'
    ),
    jsonb_build_object(
      'name',  'AASRA',
      'phone', '9820466726',
      'hours', '24×7'
    ),
    jsonb_build_object(
      'name',  'Childline',
      'phone', '1098',
      'hours', '24×7 — for anyone under 18'
    ),
    jsonb_build_object(
      'name',  'NCW (women in distress)',
      'phone', '7827170170',
      'hours', '24×7'
    )
  ),
  'e0000000-0000-0000-0000-000000000001',     -- editorial profile UUID
  'SevaPremi Editorial Team',
  'e0000000-0000-0000-0000-000000000001',     -- declared by editorial
  'mental_health',
  null,                                       -- national, not locality-scoped
  jsonb_build_object(
    'en', '',
    'hi', ''
  )
)
on conflict (slug) do update
  set title_i18n            = excluded.title_i18n,
      body_md_i18n          = excluded.body_md_i18n,
      helplines_jsonb       = excluded.helplines_jsonb,
      on_shift_editor_id    = excluded.on_shift_editor_id,
      on_shift_editor_name  = excluded.on_shift_editor_name,
      category              = excluded.category,
      off_ramp_md_i18n      = excluded.off_ramp_md_i18n,
      updated_at            = now();

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
