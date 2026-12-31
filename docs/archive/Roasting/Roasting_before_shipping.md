Act as a ruthless security & reliability reviewer trying to break my app before real users touch it.

RULES:
- IGNORE code formatting, folder naming, CSS, and minor style nitpicks.
- ONLY report bugs in these 4 buckets:
  1. Security / Data Leaks (auth bypass, IDOR, exposed secrets/keys, privilege escalation)
  2. Money / Abuse (endpoints without rate limits, unbounded payloads, ways to spam Gemini/AI bills)
  3. Data Loss / Crashes (migration risks, race conditions, crashes on bad input or down Redis/DB)
  4. Broken Core Flows (dead buttons, silent loops, broken redirects)

For EACH issue found, keep it short and give ONLY:
- Exact file + line/function
- How an attacker or user breaks it (plain English)
- Verdict: [FIX NOW BEFORE SHIP] or [SAFE TO SHIP, FIX LATER]
- 1-line "Concept to know" so I learn the underlying engineering lesson without textbook jargon.