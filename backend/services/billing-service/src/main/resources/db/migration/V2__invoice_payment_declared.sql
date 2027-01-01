-- Le client peut déclarer qu'il a payé ; le cabinet vérifie puis marque la facture « payée ».
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_declared_at timestamp(6);
