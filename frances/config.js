'use strict';
/* Um lugar só para nome, curso e versão. A chave abaixo é a publicável: quem protege os dados é o banco. */
const CONFIG={
  nome:'À demain',curso:'fr-FR',versao:'4.0.0',
  supabaseUrl:'https://sbovxslbyuxoqoliskob.supabase.co',
  supabaseChave:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNib3Z4c2xieXV4b3FvbGlza29iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NDUyNDksImV4cCI6MjExMjMyMTI0OX0.B0YcwquzcUa7q6S9OcPm1U519p9Zfs2UnuC4CJo5E4E',
  minutosPadrao:45,fusoPadrao:'America/Sao_Paulo'
};
if(typeof module!=='undefined')module.exports=CONFIG;
