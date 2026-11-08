CREATE TABLE IF NOT EXISTS products (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku VARCHAR(50) NOT NULL UNIQUE,
    pname VARCHAR(150) NOT NULL,
    pdesc TEXT,
    un VARCHAR(10) NOT NULL DEFAULT 'un',
    cost_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
    sell_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (sell_price >= 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pmove (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id  INTEGER      NOT NULL REFERENCES products(id),
  mtype        VARCHAR(10)  NOT NULL CHECK (mtype IN ('IN', 'OUT')),
  amount  INTEGER      NOT NULL CHECK (amount > 0),
  obs  TEXT,
  created   TIMESTAMP  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pmove_product
  ON pmove(product_id);