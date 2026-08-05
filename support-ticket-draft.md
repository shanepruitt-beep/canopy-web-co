Subject: Managed Agents trigger references an environment_id that doesn't exist, in either direction

Account: Shane's Individual Org (Admin: Shane)

## Summary

A scheduled trigger (`/v1/code/triggers`) has a `job_config.ccr.environment_id` that the trigger API itself won't recognize, on both the original ID and a brand new environment I created specifically to fix this. The trigger reports firing and real token/web-search spend shows up on the Cost page, but zero Managed Agents sessions ever appear in the Console under any status (Running/Idle/Rescheduling/Terminated), and no result (e.g. a git commit from the job) is ever produced.

## Trigger details

- Trigger ID: `trig_013ArsqDCGGiiVN7BqRjz9Ko`
- Name: "Canopy Web Co Daily Pipeline"
- Original `environment_id`: `env_01Ta13kpKgGcdDTz1HmFyV5s` (referenced since trigger creation, never appears in Managed Agents > Environments in the Console)
- Cron: hourly, `session_context.sources` points at a GitHub repo (`git_repository.url`), `allowed_tools: ["Bash", "PushNotification"]`

## What I observed

1. Manually ran the trigger (`RemoteTrigger run`) multiple times over several hours. Each time, the API returned a real `session_id` (e.g. `cse_01WzRmTnWn5At47nFCzWTu5e`, `cse_01NPHaWcktq5gjbk7R76Xkov`) and the trigger's `last_fired_at` updated correctly.
2. Checked `platform.claude.com/workspaces/default/sessions` with the Status filter set to include every status (Running/Idle/Rescheduling/Terminated). Result: "No matching sessions" every time, for every one of these runs.
3. Checked `platform.claude.com/cost`: real spend increased after each trigger run ($35.83 → $62.21 total this billing period across the testing window), and "Total session runtime cost" stayed at $0.00 the entire time, meaning whatever is running isn't being billed/tracked as a Managed Agents session runtime either.
4. Checked `platform.claude.com/workspaces/default/environments`: showed "No environments yet", despite the trigger actively referencing `env_01Ta13kpKgGcdDTz1HmFyV5s` in its job_config.
5. Created a brand new environment through that same Console UI (name: `canopy-web-co-prospecting`, ID: `env_013GiVHkNtgop7kuHqpCQqjs`, hosting type Cloud, networking set to Unrestricted). Console showed it as created and saved successfully.
6. Tried updating the trigger (`RemoteTrigger update`) to use this new environment_id. Got: `HTTP 400 {"error":{"message":"Environment env_013GiVHkNtgop7kuHqpCQqjs does not exist — select a valid environment for this routine","reason":"environment_not_found"}}`
7. Tried creating a brand new trigger from scratch (`RemoteTrigger create`) referencing the same new environment_id. Got the identical error: `environment_not_found`.
8. Tried creating a brand new trigger without specifying any `environment_id` at all, to see if one would be auto-provisioned. Got: `"translate job_config v1→v2: job_config must set ccr.environment_id or ccr.self_hosted_runner_pool_id"` — confirming it's required, but nothing I create through the Environments UI is accepted as valid.

## The core issue

The Managed Agents "Environments" feature in the Console (`platform.claude.com/workspaces/default/environments`) and the `job_config.ccr.environment_id` field expected by `/v1/code/triggers` appear to reference two different, disconnected systems. An environment that the Console UI confirms exists is rejected by the trigger API as nonexistent, on both `create` and `update`, with no environment_id working from either source.

## Impact

Real, unrecoverable API spend with zero usable output or observability, no way to see logs/transcripts for what these sessions actually did, and no way to build a working scheduled/unattended routine at all right now, since there's no environment_id that the trigger API will accept.

## Ask

Please look into why `job_config.ccr.environment_id` on `/v1/code/triggers` doesn't recognize environments that the Managed Agents Environments UI shows as valid and created, for this org. Also, if possible, some way to see logs/transcripts for trigger-launched sessions that don't appear on the Sessions page would help a lot with debugging this kind of issue in the future.

Happy to provide the account/org ID or any other details needed.
