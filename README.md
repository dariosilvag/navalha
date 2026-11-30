# Navalha · agendamento para barbearia (demonstração)

App no estilo Booksy para barbearias, com **dados fictícios**, feito para apresentar a ideia.

## Dois lados no mesmo app

**Agendar (cliente)**: página da barbearia com avaliações, equipe e horário de funcionamento. O cliente escolhe serviço → barbeiro (ou "sem preferência") → dia e horário livre → nome e WhatsApp. Depois pode pôr na agenda do celular (.ics) e avisar a barbearia.

**Painel da barbearia**:
- **Agenda** por barbeiro em colunas, com linha do "agora", almoço bloqueado, encaixe em horário livre e ações por horário (confirmar, atendido com forma de pagamento, faltou, cancelar).
- **Lembretes de amanhã** prontos para mandar no WhatsApp (o que mais reduz falta).
- **Clientes**: visitas, gasto, frequência de retorno, faltas e lista de **sumidos** (30+ dias sem voltar) com mensagem pronta.
- **Caixa**: faturamento, ticket médio, taxa de faltas, % agendado online, gráfico de 14 dias, **comissão de cada barbeiro**, formas de pagamento e serviços que mais faturam.
- **Serviços e equipe**: preço, duração, ativar/desativar e comissão por barbeiro (muda na hora a página do cliente).
- **Avaliações** e pedido de avaliação pelo WhatsApp.

O que o cliente agenda aparece na hora no painel.

## Como a demonstração funciona

- Site estático, sem servidor. Os dados ficam no `localStorage` de cada visitante.
- A agenda (cerca de 6 semanas de histórico e 1 semana à frente) é gerada a partir do dia de hoje; em outro dia ela é gerada de novo, mantendo os horários que o visitante marcou.
- "Restaurar dados fictícios" fica em Painel → Serviços.

## Publicar e testar

Vercel → importar o repositório → *Framework: Other*, sem build. Localmente: `python3 -m http.server 8080`.
