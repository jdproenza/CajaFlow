-- 11. Create a function to quickly get real-time balances for a specific account
-- This function skips fetching all transactions to the client and does the sum natively in Postgres
CREATE OR REPLACE FUNCTION get_account_balances(p_user_id uuid, p_account_id text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_income_usd numeric;
  v_expense_usd numeric;
  v_income_cup numeric;
  v_expense_cup numeric;
BEGIN
  -- We use COALESCE to return 0 if there are no transactions
  
  -- USD Income
  SELECT COALESCE(SUM(amount), 0) INTO v_income_usd
  FROM public.transactions
  WHERE currency = 'USD' AND type = 'INCOME' AND 
        (p_account_id = 'all' OR account_id = p_account_id);
        
  -- USD Expense
  SELECT COALESCE(SUM(amount), 0) INTO v_expense_usd
  FROM public.transactions
  WHERE currency = 'USD' AND type = 'EXPENSE' AND 
        (p_account_id = 'all' OR account_id = p_account_id);
        
  -- CUP Income
  SELECT COALESCE(SUM(amount), 0) INTO v_income_cup
  FROM public.transactions
  WHERE currency = 'CUP' AND type = 'INCOME' AND 
        (p_account_id = 'all' OR account_id = p_account_id);
        
  -- CUP Expense
  SELECT COALESCE(SUM(amount), 0) INTO v_expense_cup
  FROM public.transactions
  WHERE currency = 'CUP' AND type = 'EXPENSE' AND 
        (p_account_id = 'all' OR account_id = p_account_id);

  RETURN json_build_object(
    'USD', v_income_usd - v_expense_usd,
    'CUP', v_income_cup - v_expense_cup
  );
END;
$$;
