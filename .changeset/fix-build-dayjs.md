---
"issue-status": patch
"create-issue-status": patch
---

Fix `issue-status build` failing with `ERR_MODULE_NOT_FOUND` for `dayjs/esm/constant`, fix the `create-issue-status` bin pointing at a missing file, require Node.js `^20.19.0 || >=22.12.0`, and update all dependencies. New projects now depend on the current `issue-status` version.
