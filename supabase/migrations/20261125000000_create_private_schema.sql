-- Reserve a schema for internal database objects introduced in later tasks.
create schema eac_private;
revoke all on schema eac_private from public;
