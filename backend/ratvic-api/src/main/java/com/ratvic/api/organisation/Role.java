package com.ratvic.api.organisation;

/** Ordered from most to least privileged. The API checks these server-side on every write. */
public enum Role {
    OWNER, ADMIN, APPROVER, ANALYST, VIEWER;

    public boolean atLeast(Role required) { return this.ordinal() <= required.ordinal(); }
}
