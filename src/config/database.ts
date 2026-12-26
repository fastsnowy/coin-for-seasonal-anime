type TableName = "coins_dev" | "coins_prod";
type ViewName = "public_coins_prod" | "public_coins_dev" | "coin_value_view_dev" | "coin_value_view_prod";

const isProduction = process.env.APP_ENV === "production";

export const DB_TABLES = {
  COINS: (isProduction
    ? "coins_prod"
    : "coins_dev") satisfies TableName,
} as const;

export const DB_VIEWS = {
  PUBLIC_COINS: (isProduction ? "public_coins_prod" : "public_coins_dev") satisfies ViewName,
  COIN_VALUE: (isProduction
    ? "coin_value_view_prod"
    : "coin_value_view_dev") satisfies ViewName,
} as const;
