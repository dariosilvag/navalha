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

## Versão 2: pagamento no agendamento

- O cliente escolhe entre pagar tudo agora (com desconto no Pix), pagar só o sinal ou pagar na barbearia. A barbearia decide as regras em Ajustes.
- Formas de pagamento: Pix (QR Code e copia e cola), cartão, Apple Pay e Google Pay.
- O horário fica reservado por 10 minutos enquanto o cliente paga.
- Quem cancela no prazo recebe o valor como crédito. Quem falta perde o sinal, e o caixa mostra quanto foi recuperado.
- Depois de N faltas, o cliente passa a precisar pagar sinal.
- Clube de assinatura cobrado pelo Pix Automático.
- Cartão fidelidade, lista de espera, importação de clientes por CSV e um comparativo com o Booksy.

Tudo é simulado: a chave Pix é fictícia e nada é cobrado. A versão real precisa de um intermediador de pagamentos (PSP).

## Versão personalizada: Barbearia Mr. Karol

Endereço: `/mrkarol`. Também funciona com `?b=mrkarol`.

- Nome, endereço, nota (5,0 com 483 avaliações), os quatro barbeiros e a tabela de serviços vêm da página pública da barbearia no Booksy (consultada em novembro de 2026).
- Cada barbeiro tem seu próprio preço e duração para o mesmo serviço. Em Ajustes → Serviços → "editar", dá para mudar o preço de cada um ou desligar quem não faz o serviço.
- Clientes, agenda, caixa, avaliações, plano do Clube, telefone e chave Pix são fictícios.
- Os dados dessa versão ficam guardados separados da demonstração da "Barbearia Corte Fino".

## Mensagens automáticas no WhatsApp

O cliente recebe seis mensagens automáticas: confirmação do agendamento (com o pagamento), lembrete na véspera, lembrete 2 horas antes, agradecimento com pedido de avaliação, aviso de cancelamento (com o crédito, se houver) e convite para voltar.

Cada uma pode ser ligada, desligada e ter o texto editado em Ajustes → Mensagens. Na demonstração, as mensagens aparecem na tela e ficam no histórico. Na versão real, saem pela API oficial do WhatsApp (WhatsApp Cloud API, da Meta).

## Melhorias (dezembro/2026)

- **Remarcar:** o cliente troca o horário sozinho e mantém o que já pagou, respeitando o prazo de antecedência. O painel também remarca pela ficha do horário. Nos dois casos o cliente é avisado no WhatsApp.
- **Horários especiais e folgas** (Ajustes): feriado, folga, férias ou um dia com horário diferente, para a barbearia toda ou para um barbeiro. A página de agendamento mostra o aviso e só oferece os horários certos. O painel avisa quantos horários já marcados precisam ser remarcados.
- **Avaliação no Google:** a mensagem de agradecimento leva o link de avaliação no Google, para todos os clientes.
- **Promoção em horário vazio:** desconto nos dias e horas escolhidos, marcado nos horários na hora de agendar.
- **Mr. Karol:** versão simplificada da logo dele (escudo dourado com o K) na capa da página.
