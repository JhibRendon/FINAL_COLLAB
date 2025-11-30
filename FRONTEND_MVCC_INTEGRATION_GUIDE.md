# Frontend MVCC Integration Quick Guide

## Where to Make Changes

### 1. Admin API Wrapper (`client/src/api/adminApi.js`)

**Update the updateAdmin function to include version:**

```javascript
// BEFORE (Current)
export const updateAdmin = (adminId, data) => {
  return axios.put(`/api/admin/rbac/admins/${adminId}`, data);
};

// AFTER (With MVCC)
export const updateAdmin = (adminId, data) => {
  return axios.put(`/api/admin/rbac/admins/${adminId}`, {
    ...data,
    version: data.version  // Frontend sends version
  });
};
```

### 2. Admin Edit Page (`client/src/pages/EditAdmin.jsx`)

**Store version when fetching admin:**

```javascript
// When fetching admin data
const fetchAdmin = async () => {
  try {
    const response = await getAdminById(adminId);
    setAdmin({
      ...response.data,
      version: response.data.version || 0  // Store version
    });
  } catch (error) {
    console.error("Error fetching admin:", error);
  }
};
```

**Send version in update request:**

```javascript
// When submitting form
const handleUpdate = async (formData) => {
  try {
    await updateAdmin(adminId, {
      name: formData.name,
      email: formData.email,
      role: formData.role,
      version: admin.version  // Include current version
    });
    // Success handling
  } catch (error) {
    handleUpdateError(error);
  }
};
```

**Handle 409 Conflict response:**

```javascript
const handleUpdateError = (error) => {
  if (error.response?.status === 409) {
    // Version conflict - another user edited this admin
    const { latestAdmin, currentVersion } = error.response.data;
    
    // Show warning message
    showNotification(
      "warning",
      "Admin was modified by another user. Refreshing with latest data..."
    );
    
    // Update state with latest data
    setAdmin({
      ...latestAdmin,
      version: currentVersion
    });
    
    // Optionally show retry button
    setShowRetryButton(true);
  } else if (error.response?.status === 429) {
    // Too many requests (deduplication)
    showNotification("warning", "Request already in progress. Please wait...");
  } else {
    // Other errors
    showNotification("error", error.response?.data?.message || "Error updating admin");
  }
};
```

---

## Admin Edit Component Example

```jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getAdminById, updateAdmin } from '../api/adminApi';
import { showNotification } from '../utils/notifications';

function EditAdmin() {
  const { adminId } = useParams();
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showRetryButton, setShowRetryButton] = useState(false);

  useEffect(() => {
    fetchAdmin();
  }, [adminId]);

  const fetchAdmin = async () => {
    try {
      const response = await getAdminById(adminId);
      setAdmin({
        ...response.data.admin,
        version: response.data.admin.version || 0  // Store version
      });
      setLoading(false);
    } catch (error) {
      showNotification("error", "Failed to load admin");
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setShowRetryButton(false);

    try {
      const response = await updateAdmin(adminId, {
        name: admin.name,
        email: admin.email,
        role: admin.role,
        version: admin.version  // Send current version
      });

      // Update successful
      setAdmin({
        ...response.data.admin,
        version: response.data.admin.version
      });
      
      showNotification("success", "Admin updated successfully");
      setTimeout(() => navigate(-1), 1500);
    } catch (error) {
      handleUpdateError(error);
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateError = (error) => {
    if (error.response?.status === 409) {
      // Version conflict
      const { latestAdmin, currentVersion } = error.response.data;

      showNotification(
        "warning",
        "Admin was modified by another user. Latest data loaded."
      );

      setAdmin({
        ...latestAdmin,
        version: currentVersion
      });

      setShowRetryButton(true);
    } else if (error.response?.status === 429) {
      showNotification("warning", "Too many requests. Please wait...");
    } else {
      showNotification("error", error.response?.data?.message || "Error updating admin");
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="edit-admin-container">
      <h1>Edit Admin</h1>
      
      {/* Version info (optional) */}
      <small className="text-muted">
        Version: {admin.version}
      </small>

      <form onSubmit={handleUpdate}>
        <div className="form-group">
          <label>Name</label>
          <input
            type="text"
            value={admin.name}
            onChange={(e) => setAdmin({ ...admin, name: e.target.value })}
            disabled={updating}
          />
        </div>

        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            value={admin.email}
            onChange={(e) => setAdmin({ ...admin, email: e.target.value })}
            disabled={updating}
          />
        </div>

        <div className="form-group">
          <label>Role</label>
          <select
            value={admin.role}
            onChange={(e) => setAdmin({ ...admin, role: e.target.value })}
            disabled={updating}
          >
            <option value="Admin">Admin</option>
            <option value="SuperAdmin">SuperAdmin</option>
          </select>
        </div>

        <button type="submit" disabled={updating}>
          {updating ? "Updating..." : "Update Admin"}
        </button>

        {showRetryButton && (
          <button type="button" onClick={handleUpdate} disabled={updating}>
            Retry
          </button>
        )}
      </form>
    </div>
  );
}

export default EditAdmin;
```

---

## Manage Admins Page Example

**When listing admins, store version with each admin:**

```jsx
const [admins, setAdmins] = useState([]);

useEffect(() => {
  fetchAdmins();
}, []);

const fetchAdmins = async () => {
  try {
    const response = await getAdminsList();
    // Store version with each admin
    setAdmins(
      response.data.admins.map(admin => ({
        ...admin,
        version: admin.version || 0
      }))
    );
  } catch (error) {
    showNotification("error", "Failed to load admins");
  }
};

// When updating admin role from list
const updateAdminRole = async (adminId, newRole) => {
  const admin = admins.find(a => a._id === adminId);

  try {
    await axios.put(`/api/admin/update-admin-role/${adminId}`, {
      role: newRole,
      version: admin.version  // Include version
    });

    // Update list with new version
    setAdmins(
      admins.map(a =>
        a._id === adminId ? { ...a, role: newRole, version: a.version + 1 } : a
      )
    );

    showNotification("success", "Admin role updated");
  } catch (error) {
    if (error.response?.status === 409) {
      const { latestAdmin } = error.response.data;
      // Refresh admin in list
      setAdmins(
        admins.map(a =>
          a._id === adminId ? { ...latestAdmin, version: latestAdmin.version } : a
        )
      );
      showNotification("warning", "Admin was modified. Please try again.");
    } else {
      showNotification("error", "Error updating admin role");
    }
  }
};
```

---

## Error Message Templates

### For Users:
- **409 Conflict:** "Admin was modified by another user. Latest data has been loaded. Please review and try again."
- **429 Too Many Requests:** "Request in progress. Please wait and don't submit again."
- **400 Bad Request:** "Invalid input. Please check your entries."
- **500 Server Error:** "Server error occurred. Please try again later."

### For Debugging:
```javascript
console.log(`[MVCC] Sending update with version: ${admin.version}`);
console.log(`[MVCC] Received 409 - Latest version: ${latestAdmin.version}`);
console.log(`[MVCC] Successfully updated - New version: ${updatedAdmin.version}`);
```

---

## Checklist for Frontend Integration

- [ ] Update `adminApi.js` to send version in requests
- [ ] Store version when fetching admin data
- [ ] Handle 409 Conflict responses gracefully
- [ ] Show user-friendly error messages
- [ ] Implement retry mechanism for conflicts
- [ ] Test with concurrent edits in two browser tabs
- [ ] Test on mobile/tablet for responsive design
- [ ] Verify version increments correctly in activity logs
- [ ] Test backward compatibility (old clients without version)
- [ ] Add unit tests for conflict handling

---

## Testing the MVCC Integration

### Manual Test Steps:

1. **Open Two Tabs:**
   - Tab A: Navigate to Edit Admin page
   - Tab B: Navigate to same Edit Admin page

2. **Simulate Concurrent Edit:**
   - Tab A: Change name and save → Should succeed (v0 → v1)
   - Tab B: Change role and save → Should get 409 conflict

3. **Verify Conflict Handling:**
   - Tab B shows: "Admin was modified by another user"
   - Tab B displays latest data from Tab A
   - User can refresh and retry

4. **Verify Version Tracking:**
   - Check Admin Activity Log
   - Verify version increments logged: "v0 → v1", "v1 → v2"

---

## API Response Examples

### Successful Update (200 OK)
```json
{
  "success": true,
  "message": "Admin updated successfully",
  "admin": {
    "_id": "123abc",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "Admin",
    "version": 3
  }
}
```

### Version Conflict (409 Conflict)
```json
{
  "success": false,
  "message": "Admin was modified by another user. Please refresh and try again.",
  "code": "VERSION_CONFLICT",
  "currentVersion": 3,
  "expectedVersion": 2,
  "latestAdmin": {
    "_id": "123abc",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "SuperAdmin",
    "version": 3
  }
}
```

### Duplicate Request (429 Too Many Requests)
```json
{
  "success": false,
  "message": "Duplicate request detected. Please wait before retrying.",
  "code": "DUPLICATE_REQUEST",
  "retryAfter": 3
}
```

---

## Summary

The MVCC implementation on the backend is complete. The frontend now needs to:

1. **Send** the `version` field from stored admin data
2. **Handle** 409 Conflict responses by refreshing data
3. **Show** user-friendly messages when conflicts occur
4. **Allow** users to retry after conflicts

This completes the 6-layer concurrency protection system!
