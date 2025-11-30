# MVCC Architecture & Flow Diagrams

## 1. MVCC Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    MVCC Update Flow                             │
└─────────────────────────────────────────────────────────────────┘

    CLIENT REQUEST
         │
         ├─ GET /api/admin/123
         │  Response: { name: "John", version: 2 }
         │  └─ Store in state: admin.version = 2
         │
         └─ PUT /api/admin/rbac/admins/123
            Body: {
              name: "Jane",
              email: "jane@example.com",
              version: 2  ◄─ Include current version
            }
            
                    │
                    ▼
            
        SERVER RECEIVES REQUEST
                    │
                    ├─ Extract version from body: 2
                    │
                    ├─ Fetch current admin from DB
                    │  Current admin: { name: "Jane", version: 3 }
                    │
                    ├─ MVCC CHECK: version == currentVersion?
                    │  Expected: 2
                    │  Current:  3
                    │  Match: ✗ NO
                    │
                    └─ Return 409 Conflict
                       {
                         success: false,
                         code: "VERSION_CONFLICT",
                         currentVersion: 3,
                         expectedVersion: 2,
                         latestAdmin: { name: "Jane", version: 3 }
                       }
                    
                    │
                    ▼
            
        CLIENT RECEIVES 409
                    │
                    ├─ Detect error status 409
                    │
                    ├─ Extract latestAdmin from response
                    │
                    ├─ Update state: admin = latestAdmin
                    │  └─ admin.version = 3
                    │
                    ├─ Show message:
                    │  "Admin was modified by another user.
                    │   Latest data has been loaded."
                    │
                    └─ User clicks "Retry"
                       └─ PUT with new version: 3
                          └─ Check: 3 == 3? YES ✓
                             └─ Update succeeds
                                version: 3 → 4
                                Return: 200 OK


┌─────────────────────────────────────────────────────────────────┐
│                  SUCCESS CASE (No Conflict)                     │
└─────────────────────────────────────────────────────────────────┘

    CLIENT                          SERVER                    DATABASE
       │                               │                         │
       ├─ GET admin ─────────────────►│                          │
       │ Fetch request                │─── find admin ───────────►
       │                               │                          │
       │                               │◄─ { version: 2 } ───────┤
       │◄─ { version: 2 } ────────────┤
       │ Store version                │
       │                              │
       ├─ PUT {..., version: 2} ─────►│
       │                              ├─ Check: version match?
       │                              │ 2 == 2? YES ✓
       │                              │
       │                              ├─ Increment: 2 → 3
       │                              │
       │                              ├─ Update admin ───────────►
       │                              │                          │
       │                              │                 Save ✓
       │                              │◄─ Updated (v=3) ────────┤
       │                              │
       │◄─ 200 OK, {version: 3} ─────┤
       │
       ├─ Update UI with v=3
       │
       └─ Ready for next edit with v=3


┌─────────────────────────────────────────────────────────────────┐
│               CONFLICT CASE (Race Condition)                    │
└─────────────────────────────────────────────────────────────────┘

    USER A                      SERVER              USER B
       │                           │                   │
       ├─ GET admin (v=2) ────────►│                  │
       │                           │                  │
       │◄─ OK, {v=2} ──────────────┤                  │
       │                           │                  │
       │                      ┌────┴────┐            │
       │                      │ admin    │            │
       │                      │ v=2      │            │
       │                      └────┬────┘            │
       │                           ▲                  │
       │                           │                  │
       │                           │          GET admin (v=2) ────►
       │                           │                  │
       │ PUT {v=2, role=Admin} ────┼─►│              │
       │                           │   │              │
       │                      Check: v=2?             │
       │                      Current: v=2            │
       │                      Match: ✓ YES            │
       │                           │                  │
       │                      Update! ──┐            │
       │                      v: 2→3    │            │
       │                           │     │            │
       │                           │     └►│         ◄─ OK, {v=2}
       │                           │               │
       │◄─ 200 OK, {v=3} ──────────┤          │
       │                           │     PUT {v=2, role=SuperAdmin} ─►
       │                           │               │
       │                           │          Check: v=2?
       │                           │          Current: v=3
       │                           │          Match: ✗ NO
       │                           │
       │                           │◄─ 409 CONFLICT, {v=3}
       │                           │               │
       │                           │          See conflict msg
       │                           │          "Please refresh"
       │                           │               │
       │                           │          GET admin ────►
       │                           │               │
       │                           │               ├─ Get latest (v=3)
       │                           │
       │                           │          ◄─ OK, {v=3}
       │                           │               │
       │                           │          Update state v=3
       │                           │               │
       │                           │          PUT {v=3, role=SuperAdmin}
       │                           │               │
       │                           │          Check: v=3?
       │                           │          Current: v=3
       │                           │          Match: ✓ YES
       │                           │
       │                           │─ Update! v: 3→4
       │                           │
       │                           ◄─ 200 OK, {v=4}
       │                           │
       │                      SUCCESS!
```

---

## 2. Version Lifecycle

```
┌──────────────────────────────────────────────────────┐
│         Admin Version Lifecycle                      │
└──────────────────────────────────────────────────────┘

NEW ADMIN CREATED
    │
    ├─ Initial version: 0
    │  Status: FIRST_EDIT_POSSIBLE
    │
    ▼

USER A EDITS (change name)
    ├─ Check: v=0? ✓ Match
    ├─ Update properties
    ├─ Increment: 0 → 1
    ├─ Log: "Created User A (v0→v1)"
    ├─ Return: 200 OK, {version: 1}
    │
    ▼

VERSION HISTORY AT DB:
    │
    ├─ Version: 0 (creation)
    ├─ Version: 1 (name edit by User A)
    │
    ▼

USER B EDITS SIMULTANEOUSLY
    ├─ Sends: {version: 0}
    ├─ Check: v=0? but current is v=1
    ├─ Match: ✗ NO
    ├─ Return: 409 Conflict
    ├─ Log: "CONFLICT - Expected v=0, Got v=1"
    │
    ▼

USER B REFRESHES
    ├─ Fetches latest: {version: 1}
    ├─ Updates state
    │
    ▼

USER B RETRIES
    ├─ Sends: {version: 1}
    ├─ Check: v=1? ✓ Match
    ├─ Update properties
    ├─ Increment: 1 → 2
    ├─ Log: "Role edited by User B (v1→v2)"
    ├─ Return: 200 OK, {version: 2}
    │
    ▼

FINAL VERSION: 2
    ├─ User A made 1st change (0→1)
    ├─ User B made 2nd change (1→2)
    ├─ All changes tracked in ActivityLog
    │
    ✓ CONSISTENT FINAL STATE


┌──────────────────────────────────────────────────────┐
│         Version Number Meanings                      │
└──────────────────────────────────────────────────────┘

version: 0
    ├─ Never been edited
    ├─ Fresh admin record
    └─ Safe for first update

version: 1
    ├─ Edited once
    ├─ One change in history
    └─ Prior version was 0

version: 2
    ├─ Edited twice
    ├─ Two changes in history
    └─ Prior version was 1

version: N
    ├─ Edited N times
    ├─ N changes in activity log
    └─ Previous version was N-1
```

---

## 3. System Architecture - 6 Layers

```
┌────────────────────────────────────────────────────────────────┐
│                    CONCURRENCY PROTECTION                      │
│                      6-Layer System                            │
└────────────────────────────────────────────────────────────────┘


  LAYER 1: FRONTEND (React Component)
  ┌──────────────────────────────────────┐
  │  const [isSubmitting, setIsSubmitting] = true
  │  <button disabled={isSubmitting}>Update</button>
  │
  │  Purpose: Prevent user double-click
  │  Blocks:  UI interaction during request
  │  Status:  ✅ Implemented
  └──────────────────────────────────────┘
           │
           ▼


  LAYER 2: FRONTEND (useRef Hook)
  ┌──────────────────────────────────────┐
  │  const updateInProgressRef = useRef(false)
  │
  │  if (updateInProgressRef.current) return
  │  updateInProgressRef.current = true
  │  // ... make request
  │  updateInProgressRef.current = false
  │
  │  Purpose: Prevent React StrictMode double render
  │  Blocks:  Duplicate requests in strict mode
  │  Status:  ✅ Implemented
  └──────────────────────────────────────┘
           │
           ▼


  LAYER 3: DOM (HTML disabled Attribute)
  ┌──────────────────────────────────────┐
  │  <input disabled={isSubmitting} />
  │  <button disabled={isSubmitting} />
  │
  │  Purpose: Prevent DOM interaction
  │  Blocks:  Form input while submitting
  │  Status:  ✅ Implemented
  └──────────────────────────────────────┘
           │
           ▼


  LAYER 4: HTTP/MIDDLEWARE (Request Deduplication)
  ┌──────────────────────────────────────┐
  │  concurrencyControl.js middleware
  │
  │  - Hash request body
  │  - Check if same request in last 3 sec
  │  - If duplicate: return 429 Too Many Requests
  │  - Clear after 3 seconds
  │
  │  Purpose: Prevent exact same request twice
  │  Blocks:  Identical requests within 3 sec
  │  Status:  ✅ Implemented
  └──────────────────────────────────────┘
           │
           ▼


  LAYER 5: DATABASE (MongoDB Transactions)
  ┌──────────────────────────────────────┐
  │  session = startSession()
  │  session.startTransaction()
  │
  │  try:
  │    - Find admin
  │    - Update fields
  │    - Log activity
  │  catch:
  │    - Rollback all changes
  │    - Return error
  │
  │  Purpose: Atomic all-or-nothing updates
  │  Blocks:  Partial updates on error
  │  Status:  ✅ Implemented
  └──────────────────────────────────────┘
           │
           ▼


  LAYER 6: DATABASE (MVCC Optimistic Locking)
  ┌──────────────────────────────────────┐
  │  Check version before update
  │
  │  if (requestVersion !== currentVersion) {
  │    return 409 Conflict
  │  }
  │
  │  admin.version = currentVersion + 1
  │  await admin.save()
  │
  │  Purpose: Prevent concurrent edit conflicts
  │  Blocks:  Stale data overwrites
  │  Status:  ✅ NEWLY IMPLEMENTED
  └──────────────────────────────────────┘


  RESULT: Bulletproof concurrency control!
  
  Even if layers 1-5 somehow fail, layer 6 (MVCC) catches:
  - Multi-user simultaneous edits
  - Multi-tab edits
  - API calls from postman/curl
  - Any concurrent update attempt
  
  ✓ SAFE FINAL STATE GUARANTEED
```

---

## 4. Version Conflict Resolution Flow

```
┌────────────────────────────────────────────────────────────┐
│        Concurrent Edit Conflict Resolution                 │
└────────────────────────────────────────────────────────────┘

SCENARIO: Two users editing same admin in two browser tabs

[TIME 1] BOTH USERS OPEN ADMIN FOR EDITING
         │
         ├─ User A: Tab 1 opens
         │  └─ GET admin → version: 2
         │
         └─ User B: Tab 2 opens
            └─ GET admin → version: 2


[TIME 2] USER A MAKES FIRST EDIT
         │
         └─ User A changes name to "Alice"
            └─ Click Save
               └─ PUT {version: 2, name: "Alice"}
                  └─ Server: Check 2 == 2? YES ✓
                     └─ Update: version 2 → 3
                        └─ Return 200 OK with version: 3
                           └─ User A sees: "Saved!"
                              └─ UI updates with v=3


[TIME 3] USER B TRIES TO SAVE
         │
         └─ User B changes role to "SuperAdmin"
            └─ Click Save
               └─ PUT {version: 2, role: "SuperAdmin"}
                  └─ Server: Check 2 == 3? NO ✗
                     └─ Return 409 Conflict
                        └─ Response includes:
                           {
                             currentVersion: 3,
                             expectedVersion: 2,
                             latestAdmin: {
                               version: 3,
                               name: "Alice",  ◄─ Shows User A's change
                               role: "Admin"   ◄─ Original role
                             }
                           }


[TIME 4] USER B SEES CONFLICT MESSAGE
         │
         ├─ Frontend detects 409
         │
         ├─ Shows notification:
         │  "Admin was modified by another user.
         │   Latest data has been loaded."
         │
         ├─ Updates admin state with latestAdmin:
         │  └─ admin = {
         │       name: "Alice",      ◄─ Updated by User A
         │       role: "Admin",      ◄─ Original
         │       version: 3          ◄─ Current
         │     }
         │
         └─ Shows "Retry" button


[TIME 5] USER B REVIEWS AND RETRIES
         │
         ├─ User B sees form updated with User A's change
         │  └─ name: "Alice" (was blank, now updated)
         │
         ├─ User B decides to apply role change on top:
         │  └─ Change role to "SuperAdmin"
         │
         ├─ Click "Retry" or "Save"
         │  └─ PUT {version: 3, role: "SuperAdmin"}
         │     └─ Server: Check 3 == 3? YES ✓
         │        └─ Update: version 3 → 4
         │           └─ Save both User A's name change AND User B's role change
         │              └─ Return 200 OK with version: 4


[FINAL STATE] BOTH CHANGES APPLIED
             │
             ├─ name: "Alice" (from User A's edit)
             ├─ role: "SuperAdmin" (from User B's retry)
             ├─ version: 4 (incremented twice)
             │
             └─ Activity Log shows:
                ├─ User A: Updated name (v2→v3)
                ├─ User B: Updated role (v3→v4)
                └─ All changes preserved, nothing lost!


KEY INSIGHTS:
  ✓ User A's changes visible to User B (non-destructive)
  ✓ User B can review and re-apply their changes
  ✓ No data loss
  ✓ Clear audit trail (version increments)
  ✓ Both changes eventually applied
  ✓ Version acts as generation identifier
```

---

## 5. Activity Log Version Tracking

```
┌────────────────────────────────────────────────────────┐
│   Activity Log With Version Tracking                   │
└────────────────────────────────────────────────────────┘

Admin: john@example.com (ID: 507f1f77bcf86cd799439011)

Time      Action              Details                         Version
──────────────────────────────────────────────────────────────────────────

14:32:10  Admin Created       Initial admin creation          v0→v1
14:35:22  Admin Updated       Name changed to "John Doe"      v1→v2
14:40:15  Admin Role Updated  Role changed to Admin           v2→v3
14:45:08  Admin Perms Updated Permissions added: READ_ADMINS  v3→v4
14:50:19  Admin Role Updated  Role changed to SuperAdmin      v4→v5
15:02:45  Admin Perms Updated Permissions refreshed          v5→v6

Current Version: 6
Total Changes: 6
Last Change: 15:02:45


BENEFITS OF VERSION TRACKING:
  ✓ Audit trail shows exact sequence
  ✓ Can rollback to specific version (with additional code)
  ✓ Detect who made which change
  ✓ Identify when conflicts occurred
  ✓ Understand change timeline
  ✓ Compliance requirements met
  ✓ Security investigation possible
```

---

## 6. State Machine Diagram

```
┌──────────────────────────────────────────────────────────┐
│        Admin Update State Transitions                    │
└──────────────────────────────────────────────────────────┘


         ┌─────────────┐
         │   VIEWING   │  Initial state
         │  (no edits) │  version loaded
         └──────┬──────┘
                │
                │ User clicks "Edit"
                ▼
         ┌──────────────┐
         │   EDITING    │  Form open
         │ (unsaved)    │  version in state
         └──────┬───────┘
                │
                │ User clicks "Save"
                ▼
         ┌──────────────┐
         │  SUBMITTING  │  Request in flight
         │  (pending)   │  disabled: true
         └──────┬───────┘
                │
         ┌──────┴───────┬──────────┐
         │              │          │
    (Success)    (Conflict)    (Error)
         │              │          │
         ▼              ▼          ▼
    ┌────────┐    ┌──────────┐  ┌───────┐
    │ SAVING │    │CONFLICTED│  │ ERROR │
    │  (v→v+1)   │(show msg)│  │(retry)│
    └────┬───┘    └────┬─────┘  └───┬──┘
         │             │            │
         │  Version    │ User       │
         │  mismatch   │ refreshes  │
         │  detected   │            │
         │             ▼            │
         │        ┌──────────┐     │
         │        │ REFRESHED│     │
         │        │(new data)│     │
         │        └────┬─────┘     │
         │             │           │
         │   User retries          │
         │   with new version      │
         │             │           │
         └─────────────┴───────────┘
                │
                ▼
         ┌──────────────┐
         │  SAVED (v+1) │  Success!
         │  version++   │  Back to VIEWING
         └──────┬───────┘
                │
                │ Reload or click Edit
                ▼
         ┌─────────────┐
         │   VIEWING   │  New version
         │   (updated) │  in state
         └─────────────┘
```

---

## 7. Multi-User Timeline Example

```
┌─────────────────────────────────────────────────────────────┐
│     Multi-User Edit Timeline with MVCC                      │
└─────────────────────────────────────────────────────────────┘

Admin: admin@example.com
Initial Version: 0

TIMELINE:

14:00:00  SuperAdmin A logs in
          - GET admin → version: 0
          - Opens Edit Admin form

14:00:05  SuperAdmin B logs in
          - GET admin → version: 0
          - Opens Edit Admin form

14:00:10  SuperAdmin A changes name: "John" → "Jane"
          - PUT {version: 0, name: "Jane"}
          - Server check: 0 == 0? YES ✓
          - Update version: 0 → 1
          - Response: 200 OK
          - SuperAdmin A sees: ✓ Saved

14:00:12  SuperAdmin B tries to change role: "Admin" → "SuperAdmin"
          - PUT {version: 0, role: "SuperAdmin"}
          - Server check: 0 == 1? NO ✗
          - Response: 409 Conflict
          - latestAdmin: {name: "Jane", version: 1}
          - SuperAdmin B sees: ⚠️ Conflict message

14:00:15  SuperAdmin B refreshes
          - GET admin → version: 1
          - Form updated with Jane's name
          - role field still shows "Admin"

14:00:18  SuperAdmin B applies role change again
          - PUT {version: 1, name: "Jane", role: "SuperAdmin"}
          - Server check: 1 == 1? YES ✓
          - Update version: 1 → 2
          - Response: 200 OK
          - SuperAdmin B sees: ✓ Saved

14:00:20  Final state
          - name: "Jane" (from SuperAdmin A)
          - role: "SuperAdmin" (from SuperAdmin B)
          - version: 2
          - Both changes applied!

Activity Log:
├─ 14:00:10 SuperAdmin A: Changed name to Jane (v0→v1)
└─ 14:00:18 SuperAdmin B: Changed role to SuperAdmin (v1→v2)
```

---

## 8. Error Response Handling

```
┌──────────────────────────────────────────────┐
│    HTTP Status Codes & Responses             │
└──────────────────────────────────────────────┘

200 OK - SUCCESS
┌─────────────────────────────────────┐
│ {                                   │
│   success: true,                    │
│   message: "Admin updated...",     │
│   admin: {                          │
│     version: 3  ← NEW version       │
│   }                                 │
│ }                                   │
│                                     │
│ Action: Update successful!          │
│ UI: Show success message            │
│ State: Update admin object          │
│ Next: Allow new edits               │
└─────────────────────────────────────┘


409 CONFLICT - VERSION MISMATCH
┌────────────────────────────────────────┐
│ {                                      │
│   success: false,                      │
│   message: "Admin was modified...",   │
│   code: "VERSION_CONFLICT",           │
│   expectedVersion: 2,                  │
│   currentVersion: 3,  ← WHAT DB HAS   │
│   latestAdmin: {                       │
│     version: 3,  ← CURRENT           │
│     name: "Other User's Change"       │
│   }                                    │
│ }                                      │
│                                        │
│ Action: Version mismatch detected!     │
│ UI: Show conflict warning              │
│ State: Update with latestAdmin         │
│ Next: User can retry                   │
└────────────────────────────────────────┘


429 TOO MANY REQUESTS - DUPLICATE
┌────────────────────────────────────┐
│ {                                  │
│   success: false,                  │
│   message: "Duplicate request...", │
│   code: "DUPLICATE_REQUEST",       │
│   retryAfter: 3                    │
│ }                                  │
│                                    │
│ Action: Same request sent twice    │
│ UI: Show "please wait" message     │
│ State: Keep previous state         │
│ Next: Automatically retry          │
└────────────────────────────────────┘


400 BAD REQUEST - VALIDATION ERROR
┌────────────────────────────────────┐
│ {                                  │
│   success: false,                  │
│   message: "Invalid role...",      │
│   code: "VALIDATION_ERROR"         │
│ }                                  │
│                                    │
│ Action: Bad input from client      │
│ UI: Show validation error          │
│ State: Keep form data              │
│ Next: User corrects and retries    │
└────────────────────────────────────┘


500 SERVER ERROR
┌────────────────────────────────────┐
│ {                                  │
│   success: false,                  │
│   message: "Server error"          │
│ }                                  │
│                                    │
│ Action: Unexpected server error    │
│ UI: Show error message             │
│ State: Keep form data              │
│ Next: User retries after wait      │
└────────────────────────────────────┘
```

---

## Summary

These diagrams show:

1. **Flow Diagram** - How MVCC processes requests step by step
2. **Version Lifecycle** - How version numbers progress
3. **6 Layers** - Complete concurrency protection system
4. **Conflict Resolution** - How conflicts are detected and handled
5. **Activity Log** - How versions are tracked in history
6. **State Machine** - Frontend state transitions during update
7. **Timeline** - Real-world multi-user scenario
8. **Error Responses** - How different errors are communicated

All these work together to provide **bulletproof concurrent edit protection**!
