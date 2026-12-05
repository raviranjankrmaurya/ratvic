-- Clerk coexistence: an account can be reached with our own JWT or with a Clerk session JWT.
-- Organisation and role stay in this database; Clerk only supplies the identity.

alter table user_accounts
    add column external_subject varchar(255),
    add column external_provider varchar(40);

comment on column user_accounts.external_subject is
    'Subject (sub) of the external identity provider, e.g. Clerk user_xxx';
comment on column user_accounts.external_provider is
    'Which provider issued external_subject; currently only "clerk"';

-- One identity maps to exactly one account.
create unique index uq_user_accounts_external_subject
    on user_accounts (external_provider, external_subject)
    where external_subject is not null;

create index idx_user_accounts_email_lower on user_accounts (lower(email));
