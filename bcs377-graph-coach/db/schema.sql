CREATE TABLE IF NOT EXISTS users (
                                     id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                                     username varchar(24) NOT NULL UNIQUE,
    email varchar(254) NOT NULL UNIQUE,
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
    );

CREATE TABLE IF NOT EXISTS sessions (
                                        sid varchar PRIMARY KEY,
                                        sess json NOT NULL,
                                        expire timestamp(6) NOT NULL
    );

CREATE INDEX IF NOT EXISTS sessions_expire_idx ON sessions (expire);