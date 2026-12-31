<?php
declare(strict_types=1);

interface PaymentGateway {
    public function create(array $attempt, string $returnUrl): array;
    public function status(array $attempt): array;
}

final class GatewayUnavailable extends RuntimeException {}

function phonepeConfiguration(array $env): array {
    $mode = $env['PHONEPE_ENV'] ?? 'sandbox';
    $base = rtrim($env['APP_URL'] ?? '', '/');
    $url = parse_url($base);
    $local = in_array($url['host'] ?? '', ['localhost','127.0.0.1','[::1]'], true);
    $validUrl = $url && !isset($url['user']) && !isset($url['pass']) && !isset($url['query']) && !isset($url['fragment']) &&
        (($url['scheme'] ?? '') === 'https' || ($mode === 'sandbox' && $local && ($url['scheme'] ?? '') === 'http'));
    $configured = in_array($mode, ['sandbox','live'], true) && $validUrl && function_exists('curl_init');
    // Webhook credentials are optional. Hosted checkout and status polling
    // authenticate with the OAuth credentials above.
    foreach (['PHONEPE_CLIENT_ID','PHONEPE_CLIENT_SECRET','PHONEPE_CLIENT_VERSION'] as $key) {
        $configured = $configured && trim((string)($env[$key] ?? '')) !== '';
    }
    return ['environment'=>$mode === 'live' ? 'live' : 'sandbox', 'configured'=>(bool)$configured,
        'enabled'=>$configured && filter_var($env['PHONEPE_ENABLED'] ?? false, FILTER_VALIDATE_BOOLEAN)];
}

final class PhonePeGateway implements PaymentGateway {
    private ?string $token = null;
    private int $tokenExpires = 0;
    public function __construct(private array $env) {}

    private function request(string $url, ?string $body, array $headers): array {
        $curl = curl_init($url);
        curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_FOLLOWLOCATION=>false,
            CURLOPT_CONNECTTIMEOUT=>5, CURLOPT_TIMEOUT=>15, CURLOPT_SSL_VERIFYPEER=>true,
            CURLOPT_SSL_VERIFYHOST=>2, CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS, CURLOPT_HTTPHEADER=>$headers]);
        if ($body !== null) curl_setopt_array($curl, [CURLOPT_POST=>true, CURLOPT_POSTFIELDS=>$body]);
        $raw = curl_exec($curl);
        $status = (int)curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        curl_close($curl);
        if ($raw === false) throw new GatewayUnavailable('Payment provider is temporarily unavailable. Check status before retrying.');
        $data = json_decode($raw, true);
        if ($status < 200 || $status >= 300 || !is_array($data)) {
            // Never log response bodies, tokens or merchant credentials.
            throw new GatewayUnavailable('Payment provider request failed. Check status before retrying.', $status);
        }
        return $data;
    }

    private function base(): string {
        return ($this->env['PHONEPE_ENV'] ?? 'sandbox') === 'live'
            ? 'https://api.phonepe.com/apis/pg' : 'https://api-preprod.phonepe.com/apis/pg-sandbox';
    }

    private function token(): string {
        if ($this->token !== null && $this->tokenExpires > time()+60) return $this->token;
        if (!phonepeConfiguration($this->env)['configured']) throw new GatewayUnavailable('PhonePe is not configured.');
        $url = ($this->env['PHONEPE_ENV'] ?? 'sandbox') === 'live'
            ? 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token' : $this->base().'/v1/oauth/token';
        $result = $this->request($url, http_build_query([
            'client_id'=>$this->env['PHONEPE_CLIENT_ID'], 'client_secret'=>$this->env['PHONEPE_CLIENT_SECRET'],
            'client_version'=>$this->env['PHONEPE_CLIENT_VERSION'], 'grant_type'=>'client_credentials'
        ]), ['Content-Type: application/x-www-form-urlencoded']);
        if (empty($result['access_token']) || (int)($result['expires_at'] ?? 0) <= time()) throw new GatewayUnavailable('Payment authorization unavailable.');
        $this->tokenExpires = (int)$result['expires_at'];
        return $this->token = $result['access_token'];
    }

    private function call(string $path, ?array $body = null): array {
        for ($try = 0; $try < 2; $try++) {
            try {
                return $this->request($this->base().$path, $body === null ? null : json_encode($body, JSON_THROW_ON_ERROR),
                    ['Content-Type: application/json', 'Authorization: O-Bearer '.$this->token()]);
            } catch (GatewayUnavailable $e) {
                if ($try === 0 && $e->getCode() === 401) { $this->token = null; continue; }
                throw $e;
            }
        }
        throw new GatewayUnavailable('Payment authorization unavailable.');
    }

    public function create(array $attempt, string $returnUrl): array {
        return $this->call('/checkout/v2/pay', [
            'merchantOrderId'=>$attempt['merchant_order_id'], 'amount'=>(int)$attempt['amount_paise'], 'expireAfter'=>1200,
            'paymentFlow'=>['type'=>'PG_CHECKOUT', 'merchantUrls'=>['redirectUrl'=>$returnUrl]]
        ]);
    }

    public function status(array $attempt): array {
        if ($attempt['environment'] !== ($this->env['PHONEPE_ENV'] ?? 'sandbox')) throw new GatewayUnavailable('Payment belongs to a different gateway environment.');
        return $this->call('/checkout/v2/order/'.rawurlencode($attempt['merchant_order_id']).'/status?details=true');
    }
}

function validPhonepeCheckoutUrl(string $url): bool {
    $parts = parse_url($url);
    return $parts && ($parts['scheme'] ?? '') === 'https' && !isset($parts['user']) && !isset($parts['pass']) &&
        (!isset($parts['port']) || $parts['port'] === 443) &&
        (bool)preg_match('/(^|\.)phonepe\.com$/i', $parts['host'] ?? '');
}

function validPhonepeWebhook(array $env, string $authorization): bool {
    $user = $env['PHONEPE_WEBHOOK_USERNAME'] ?? '';
    $pass = $env['PHONEPE_WEBHOOK_PASSWORD'] ?? '';
    return $user !== '' && $pass !== '' && hash_equals(hash('sha256', $user.':'.$pass), $authorization);
}
