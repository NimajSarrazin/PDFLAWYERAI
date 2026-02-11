-- Fix Security Advisor 0014: extension in public
-- Move vector (pgvector) from public schema to extensions schema
CREATE SCHEMA IF NOT EXISTS extensions;

ALTER EXTENSION vector SET SCHEMA extensions;
