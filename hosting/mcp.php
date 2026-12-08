<?php

/**
 * Servidor MCP do site do escritório — transporte Streamable HTTP, sem sessão,
 * somente leitura. É o endpoint anunciado em `.well-known/mcp/server-card.json`.
 *
 * Por que PHP: o site é estático, mas a hospedagem (Hostinger) roda PHP. Um
 * arquivo só, sem dependência, ao lado do `index.html`.
 *
 * Por que `/mcp.php` e não `/mcp`: o endereço funciona mesmo que o
 * `.htaccess` não seja aplicado — não depende de regra de reescrita.
 *
 * O conteúdo vem do `informacoes-publicas.json` gerado no build a partir do
 * `siteContent.ts`; nada de texto do escritório mora aqui. Nome e versão
 * precisam bater com o server card.
 *
 * Escrito para PHP 7.4 ou mais novo.
 */

declare(strict_types=1);

const SITE_URL = 'https://taniameloadvogada.com.br';
const SERVER_NAME = 'br.com.taniameloadvogada/site';
const SERVER_TITLE = 'Tânia Melo Advocacia Previdenciária';
const SERVER_VERSION = '1.0.0';
/** A mais nova primeiro: é a oferecida quando o cliente pede uma desconhecida. */
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const TOPICS = ['servicos', 'duvidas', 'contato'];

const RESOURCES = [
    [
        'uri' => SITE_URL . '/index.md',
        'file' => 'index.md',
        'name' => 'site',
        'title' => 'Página institucional em Markdown',
        'mimeType' => 'text/markdown',
    ],
    [
        'uri' => SITE_URL . '/llms.txt',
        'file' => 'llms.txt',
        'name' => 'llms',
        'title' => 'Mapa do site para modelos de linguagem',
        'mimeType' => 'text/plain',
    ],
    [
        'uri' => SITE_URL . '/informacoes-publicas.json',
        'file' => 'informacoes-publicas.json',
        'name' => 'informacoes-publicas',
        'title' => 'Serviços, dúvidas frequentes e contato',
        'mimeType' => 'application/json',
    ],
];

final class RpcError extends Exception
{
}

function send(int $status, ?array $body = null): void
{
    http_response_code($status);
    if ($body !== null) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    exit;
}

function rpcError($id, int $code, string $message): array
{
    return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $message]];
}

function publicInformation(): array
{
    $json = @file_get_contents(__DIR__ . '/informacoes-publicas.json');
    $data = $json === false ? null : json_decode($json, true);
    if (!is_array($data)) {
        throw new RpcError('Informações do site indisponíveis.', -32603);
    }
    return $data;
}

function informationTool(): array
{
    return [
        'name' => 'informacoes_publicas',
        'title' => 'Informações públicas do escritório',
        'description' => 'Consulta serviços previdenciários, dúvidas frequentes ou o canal público de contato do escritório. Esta ferramenta apenas lê informações já publicadas no site.',
        'inputSchema' => [
            'type' => 'object',
            'properties' => ['topic' => ['type' => 'string', 'enum' => TOPICS]],
            'required' => ['topic'],
            'additionalProperties' => false,
        ],
        'annotations' => ['readOnlyHint' => true, 'openWorldHint' => false],
    ];
}

function callTool(array $params): array
{
    if (($params['name'] ?? null) !== 'informacoes_publicas') {
        throw new RpcError('Ferramenta desconhecida.', -32602);
    }
    $topic = $params['arguments']['topic'] ?? null;
    if (!in_array($topic, TOPICS, true)) {
        return [
            'content' => [['type' => 'text', 'text' => 'Tema não reconhecido. Use: ' . implode(', ', TOPICS) . '.']],
            'isError' => true,
        ];
    }
    $information = publicInformation()[$topic];
    return [
        'content' => [[
            'type' => 'text',
            'text' => json_encode($information, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT),
        ]],
        'structuredContent' => $information,
        'isError' => false,
    ];
}

function readResource(array $params): array
{
    foreach (RESOURCES as $resource) {
        if ($resource['uri'] !== ($params['uri'] ?? null)) {
            continue;
        }
        $text = @file_get_contents(__DIR__ . '/' . $resource['file']);
        if ($text === false) {
            break;
        }
        return ['contents' => [['uri' => $resource['uri'], 'mimeType' => $resource['mimeType'], 'text' => $text]]];
    }
    throw new RpcError('Recurso não encontrado.', -32002);
}

function handle(string $method, array $params)
{
    switch ($method) {
        case 'initialize':
            $requested = $params['protocolVersion'] ?? null;
            return [
                'protocolVersion' => in_array($requested, PROTOCOL_VERSIONS, true) ? $requested : PROTOCOL_VERSIONS[0],
                'capabilities' => [
                    'tools' => ['listChanged' => false],
                    'resources' => ['subscribe' => false, 'listChanged' => false],
                ],
                'serverInfo' => [
                    'name' => SERVER_NAME,
                    'title' => SERVER_TITLE,
                    'version' => SERVER_VERSION,
                    'websiteUrl' => SITE_URL . '/',
                ],
                'instructions' => 'Informações gerais e públicas de um escritório de advocacia previdenciária. Não substituem a análise individual de um caso; para atendimento, use o contato informado.',
            ];
        case 'ping':
            return new stdClass();
        case 'tools/list':
            return ['tools' => [informationTool()]];
        case 'tools/call':
            return callTool($params);
        case 'resources/list':
            return ['resources' => array_map(function (array $resource) {
                unset($resource['file']);
                return $resource;
            }, RESOURCES)];
        case 'resources/read':
            return readResource($params);
        default:
            throw new RpcError('Método não suportado.', -32601);
    }
}

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id');
header('X-Robots-Tag: noindex');

$httpMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($httpMethod === 'OPTIONS') {
    send(204);
}
if ($httpMethod !== 'POST') {
    // Sem fluxo SSE iniciado pelo servidor: a especificação manda responder 405.
    header('Allow: POST, OPTIONS');
    send(405, rpcError(null, -32000, 'Use POST com uma mensagem JSON-RPC. Server card: ' . SITE_URL . '/.well-known/mcp/server-card.json'));
}

$headerVersion = $_SERVER['HTTP_MCP_PROTOCOL_VERSION'] ?? null;
if ($headerVersion !== null && !in_array($headerVersion, PROTOCOL_VERSIONS, true)) {
    send(400, rpcError(null, -32600, 'Versão do protocolo não suportada.'));
}

$message = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($message)) {
    send(400, rpcError(null, -32700, 'JSON inválido.'));
}
if ($message === [] || isset($message[0])) {
    send(400, rpcError(null, -32600, 'Envie uma mensagem por requisição.'));
}
// Notificação (sem id) ou resposta do cliente: nada a devolver.
if (!isset($message['method']) || !array_key_exists('id', $message)) {
    send(202);
}
if (!is_string($message['method'])) {
    send(400, rpcError($message['id'], -32600, 'Requisição inválida.'));
}

$params = $message['params'] ?? [];
try {
    $result = handle($message['method'], is_array($params) ? $params : []);
    send(200, ['jsonrpc' => '2.0', 'id' => $message['id'], 'result' => $result]);
} catch (RpcError $error) {
    send(200, rpcError($message['id'], $error->getCode(), $error->getMessage()));
}
