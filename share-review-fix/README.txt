Duck Ratings — Supabase Review Fix

This bundle contains the SQL and app-side behavior for allowing each signed-in user to have one review per professor and course, and to replace that review on resubmission.

CONTENTS
- migrations/202612100001_one_review_per_course_professor.sql
  Adds a unique index for user + professor + normalized course code. It stops if duplicate rows already exist.
- migrations/202612100002_allow_own_review_replacement.sql
  Allows authenticated users to update only their own review rows.
- migrations/202612100003_grant_review_access.sql
  Grants required table/sequence privileges, enables row-level security, adds read/insert/update policies, and includes the unique review index as a self-contained setup.
- cleanup-duplicate-reviews.sql
  Optional, destructive cleanup if the unique-index migration reports pre-existing duplicates. It keeps the newest row for each user/professor/course. Back up the database before running it.

HOW TO APPLY
1. In Supabase, open the SQL Editor for the same project the app uses.
2. If you have not applied any review SQL yet, run migration 003 by itself. It includes the unique constraint and needed access policies.
3. If migration 003 reports pre-existing duplicate reviews, first back up the database. Review and run cleanup-duplicate-reviews.sql only if you agree to remove older duplicate rows. Then run migration 003 again.
4. Refresh the app and submit a review. Re-submitting the same professor/course replaces the signed-in user's existing review.

SECURITY NOTE
This bundle intentionally does not contain Supabase URLs, API keys, passwords, user emails, or review records. Do not share secrets in a public issue or chat.
