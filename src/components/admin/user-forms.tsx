"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { changeRoles, createUser, deleteUsers, updateUser } from "@/app/admin/(dash)/users/actions";
import { ROLE_LABELS, ROLES } from "@/lib/roles";

type State = { ok?: boolean; error?: string; message?: string; id?: string };

function Notice({ s }: { s: State }) {
  if (s.error)
    return (
      <div className="notice notice-error">
        <p>
          <strong>Error:</strong> {s.error}
        </p>
      </div>
    );
  if (s.ok)
    return (
      <div className="notice notice-success">
        <p>
          {s.message} {s.id && <Link href={`/admin/users/${s.id}/`}>Edit user</Link>}
        </p>
      </div>
    );
  return null;
}

function genPassword() {
  const a = new Uint8Array(18);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, "x");
}

function PasswordField({ required }: { required?: boolean }) {
  const [show, setShow] = useState(required);
  const [pw, setPw] = useState(required ? "" : "");
  useEffect(() => {
    if (required) setPw(genPassword());
  }, [required]);
  return show ? (
    <>
      <input name="password" type="text" className="regular-text" value={pw} onChange={(e) => setPw(e.target.value)} minLength={12} required={required} autoComplete="new-password" />
      <p className="description">At least 12 characters. Copy it now; it won&apos;t be shown again.</p>
    </>
  ) : (
    <button type="button" className="button" onClick={() => (setShow(true), setPw(genPassword()))}>
      Set New Password
    </button>
  );
}

const RoleSelect = ({ value }: { value?: string }) => (
  <select name="role" defaultValue={value ?? "subscriber"}>
    {ROLES.map((r) => (
      <option key={r} value={r}>
        {ROLE_LABELS[r]}
      </option>
    ))}
  </select>
);

export function NewUserForm() {
  const [s, action, pending] = useActionState(createUser, {});
  return (
    <form action={action}>
      <Notice s={s} />
      <p>Create a brand new user and add them to this site.</p>
      <table className="form-table" role="presentation">
        <tbody>
          <tr>
            <th><label htmlFor="email">Email (required)</label></th>
            <td><input id="email" name="email" type="email" className="regular-text" required /></td>
          </tr>
          <tr>
            <th><label htmlFor="name">Display name</label></th>
            <td><input id="name" name="name" type="text" className="regular-text" /></td>
          </tr>
          <tr>
            <th><label>Password</label></th>
            <td><PasswordField required /></td>
          </tr>
          <tr>
            <th><label htmlFor="role">Role</label></th>
            <td><RoleSelect /></td>
          </tr>
        </tbody>
      </table>
      <p className="submit">
        <button className="button button-primary" disabled={pending}>Add New User</button>
      </p>
    </form>
  );
}

export function EditUserForm({ id, user, self, canSetRole }: { id: string; user: { name: string; email: string; role: string; bio: string }; self: boolean; canSetRole: boolean }) {
  const [s, action, pending] = useActionState(updateUser.bind(null, id), {});
  return (
    <form action={action}>
      <Notice s={s} />
      <h2>Name</h2>
      <table className="form-table" role="presentation">
        <tbody>
          {canSetRole && !self && (
            <tr>
              <th><label htmlFor="role">Role</label></th>
              <td><RoleSelect value={user.role} /></td>
            </tr>
          )}
          <tr>
            <th><label htmlFor="name">Display name</label></th>
            <td><input id="name" name="name" type="text" className="regular-text" defaultValue={user.name} required /></td>
          </tr>
        </tbody>
      </table>
      <h2>Contact Info</h2>
      <table className="form-table" role="presentation">
        <tbody>
          <tr>
            <th>Email</th>
            <td>
              <input type="email" className="regular-text" value={user.email} readOnly disabled />
              <p className="description">The email address is the login and can&apos;t be changed here.</p>
            </td>
          </tr>
        </tbody>
      </table>
      <h2>About {self ? "Yourself" : "the user"}</h2>
      <table className="form-table" role="presentation">
        <tbody>
          <tr>
            <th><label htmlFor="bio">Biographical Info</label></th>
            <td>
              <textarea id="bio" name="bio" rows={5} className="large-text" defaultValue={user.bio} />
              <p className="description">Share a little biographical information to fill out the author profile.</p>
            </td>
          </tr>
        </tbody>
      </table>
      <h2>Account Management</h2>
      <table className="form-table" role="presentation">
        <tbody>
          <tr>
            <th>New Password</th>
            <td><PasswordField /></td>
          </tr>
        </tbody>
      </table>
      <p className="submit">
        <button className="button button-primary" disabled={pending}>{self ? "Update Profile" : "Update User"}</button>
      </p>
    </form>
  );
}

export type UserRow = { id: string; name: string; email: string; role: string; posts: number; locked: boolean };

export function UsersTable({ rows, me }: { rows: UserRow[]; me: string }) {
  const router = useRouter();
  const [sel, setSel] = useState<string[]>([]);
  const [role, setRole] = useState("");
  const [bulk, setBulk] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn();
      setSel([]);
      router.refresh();
    });
  const selectable = rows.filter((r) => r.id !== me && !r.locked);
  return (
    <>
      <div className="tablenav top">
        <div className="actions">
          <select value={bulk} onChange={(e) => setBulk(e.target.value)} aria-label="Bulk actions">
            <option value="">Bulk actions</option>
            <option value="delete">Delete</option>
          </select>
          <button type="button" className="button" disabled={!sel.length || bulk !== "delete" || pending} onClick={() => confirm(`Delete ${sel.length} users?`) && run(() => deleteUsers(sel))}>
            Apply
          </button>
          <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Change role to">
            <option value="">Change role to…</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
          <button type="button" className="button" disabled={!sel.length || !role || pending} onClick={() => run(() => changeRoles(sel, role))}>
            Change
          </button>
        </div>
        <div className="tablenav-pages">{rows.length} items</div>
      </div>
      <table className="wp-list-table widefat fixed striped">
        <thead>
          <tr>
            <td className="check-column">
              <input type="checkbox" aria-label="Select all" checked={selectable.length > 0 && sel.length === selectable.length} onChange={(e) => setSel(e.target.checked ? selectable.map((r) => r.id) : [])} />
            </td>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th style={{ width: 80 }}>Posts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th className="check-column">
                {r.id !== me && !r.locked && (
                  <input type="checkbox" aria-label={`Select ${r.name}`} checked={sel.includes(r.id)} onChange={(e) => setSel(e.target.checked ? [...sel, r.id] : sel.filter((x) => x !== r.id))} />
                )}
              </th>
              <td>
                <strong>
                  <Link className="row-title" href={r.id === me ? "/admin/profile/" : `/admin/users/${r.id}/`}>{r.name}</Link>
                </strong>
                <div className="row-actions">
                  <span>
                    <Link href={r.id === me ? "/admin/profile/" : `/admin/users/${r.id}/`}>Edit</Link>
                  </span>
                  {r.id !== me && !r.locked && (
                    <span className="delete">
                      <button type="button" onClick={() => confirm(`Delete ${r.name}?`) && run(() => deleteUsers([r.id]))}>Delete</button>
                    </span>
                  )}
                </div>
              </td>
              <td><a href={`mailto:${r.email}`}>{r.email}</a></td>
              <td>{ROLE_LABELS[r.role as keyof typeof ROLE_LABELS] ?? r.role}{r.locked && <span className="description"> (site owner)</span>}</td>
              <td><Link href={`/admin/posts/`}>{r.posts}</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
