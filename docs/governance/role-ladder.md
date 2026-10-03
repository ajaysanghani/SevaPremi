# Role Ladder — Public Face

## Purpose

The six-tier public face of the SevaPremi role hierarchy: Saathi → Mentor → Steward → State Council → India Council → NRI Council → Global Advisory. Under the hood it's a three-axis model (Seasoning / Mandate / Function) — see [saathi-hierarchy.md](../saathi-hierarchy.md) for the full mechanics; this doc is the **public-facing summary** the community uses to navigate.

## The ladder

| Tier | Public title           | Earned how                                                                                                 | Scope                    |
| ---- | ---------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------ |
| 1    | **SevaSaathi**         | Apply + complete onboarding; first 10h field activity                                                      | Neighbourhood / Locality |
| 2    | **SevaMentor**         | 500h Seasoning (Mentor-Saathi) OR lateral credential (Domain Expert badge); accept mentor responsibilities | Locality / Area Cluster  |
| 3    | **SevaSteward**        | Mentor + 250h+ cross-circle work; nominated by Mentor peers; reviewed by State Council                     | District / Sub-Region    |
| 4    | **SevaStateCouncil**   | Elected from Stewards in a state for a 24-month term                                                       | State                    |
| 5    | **SevaIndiaCouncil**   | Elected from State Councils; oversees national programs                                                    | National                 |
| 6    | **SevaNRICouncil**     | Elected by NRI members; coordinates diaspora programs + fundraising                                        | Global diaspora          |
| 7    | **SevaGlobalAdvisory** | Invited senior advisors; non-voting at India Council; convening role                                       | Global (advisory)        |

## How tiers relate

- **Tiers 1–3** are _operational_ — Saathi / Mentor / Steward do field work, mentorship, cross-circle moderation.
- **Tiers 4–7** are _governance-only_ — Councils ratify policy, approve major decisions, elect each other. They **do not run programs**; unit operating teams do (see [super-admin.md](./super-admin.md)).
- A user can hold multiple tiers simultaneously (e.g., Mentor + State Council seat).

## Mandate vs Seasoning vs Function

Per [saathi-hierarchy.md](../saathi-hierarchy.md):

- **Seasoning** = hours-earned ladder, individual progression. Tracked nightly.
- **Mandate** = geographic scope, granted by next tier up. Manual.
- **Function** = derived label (Doer / Coordinator / Steward / Governance) used in UI.

## Data model

- `profiles.tier_public` (denormalized, refreshed nightly)
- `authority_credentials` for tier grants
- `council_seats` for elected positions (tiers 4–7)

See [foundations/identity-roles.md](../foundations/identity-roles.md).

## Help articles

- `/help/seva-saathi`, `/help/seva-mentor`, `/help/seva-steward`
- `/help/state-council`, `/help/india-council`, `/help/nri-council`, `/help/global-advisory`
- All linked from the public ladder graphic on `/community`
