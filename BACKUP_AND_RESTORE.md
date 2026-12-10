# Backup and Restore

Use this workflow to keep a restorable copy of code and SQL before major changes.
The archive includes the current working tree (including uncommitted source
changes), while the Git bundle contains committed history only.

The archive deliberately excludes environment files, local Supabase/Vercel
credentials and caches, private keys, logs, dependencies, and build output.
It does not contain customer data or secret values. Re-enter production secrets
directly in the relevant provider dashboards when restoring; keep their values
in a password manager, not in this repository or backup.

## Create backup package

```bash
./scripts/backup-and-export.sh
```

This generates a timestamped folder under `backups/` with:
- compressed project archive (`.tar.gz`)
- complete git history bundle (`.bundle`)
- copies of local SQL setup scripts
- optional live Supabase public schema export (if Supabase CLI is linked)

The backup folder is local and is ignored by Git. For disaster recovery, copy
the archive and bundle to an encrypted external drive or a private backup
location. Do not rely on a backup stored only on the same computer.
The archive itself is not encrypted.

## Restore code from archive

```bash
mkdir -p ~/restore-metrotrust
tar -xzf backups/<timestamp>/metrotrust-app-<timestamp>.tar.gz -C ~/restore-metrotrust
```

## Restore git history from bundle

```bash
git clone backups/<timestamp>/metrotrust-app-<timestamp>.bundle metrotrust-restored
```

## Restore database structure

The copied local SQL files are setup scripts/migrations, not a single
standalone database snapshot. Apply only the scripts needed for the new project,
individually and in the order documented in the relevant setup guide. They do
not contain customer rows.

If available, the live Supabase schema export is the closest schema-only
restore source:

```bash
psql "<your-connection-string>" -f backups/<timestamp>/sql/supabase-public-schema.sql
```

This restores schema, not customer data. Use Supabase's managed backup or
point-in-time recovery for production customer data; never put customer data in
the starter project or code backup.

After restoring code, install dependencies, configure new provider secrets
without copying old production credentials, then review the setup guides for
the new project's Supabase, Zoho, DNS, and deployment settings.
