-- Data em que cada membro entrou na guilda (o dia da 1ª exportação em que o nick apareceu).
-- Usada para destacar os novatos por 5 dias no quadro. Seguro para executar mais de uma vez.
-- Quem já estava na lista fica com a data em branco (não se sabe quando entrou): não aparece como novato.
-- Sem esta coluna o resto funciona (login criado e removido sozinho); só o destaque de novato não aparece.

alter table public.guild_members add column if not exists joined_at date;

notify pgrst, 'reload schema';
