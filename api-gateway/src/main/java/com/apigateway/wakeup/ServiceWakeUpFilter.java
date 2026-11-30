package com.apigateway.wakeup;

import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.time.Duration;

@Component
public class ServiceWakeUpFilter implements GlobalFilter, Ordered {

    private static final String EUREKA_URL =
            "https://eureka-service-0gqf.onrender.com";

    private static final String CONFIG_URL =
            "https://config-server-2pkz.onrender.com";

    private static final String AUTH_URL =
            "https://auth-service-fr33.onrender.com";

    private static final String USER_URL =
            "https://user-service-4h9p.onrender.com";

    private static final String SHIFT_URL =
            "https://shift-service-3be9.onrender.com";

    private static final String MASTER_URL =
            "https://master-service-6mja.onrender.com";

    private static final String COMMON_URL =
            "https://common-service-tc3i.onrender.com";

    private static final Duration REQUEST_TIMEOUT =
            Duration.ofSeconds(90);

    private static final Duration RETRY_DELAY =
            Duration.ofSeconds(2);

    private static final int MAX_ATTEMPTS = 30;

    private final WebClient webClient;

    public ServiceWakeUpFilter(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.build();
    }

    @Override
    public Mono<Void> filter(
            ServerWebExchange exchange,
            GatewayFilterChain chain) {

        if (exchange.getRequest().getMethod() == HttpMethod.OPTIONS) {
            return chain.filter(exchange);
        }

        String path = exchange.getRequest()
                .getURI()
                .getPath();

        return wakeInfrastructure()
                .then(wakeRequiredServices(path))
                .then(chain.filter(exchange));
    }

    private Mono<Void> wakeInfrastructure() {

        return wakeService(EUREKA_URL)
                .then(waitForEureka())
                .then(wakeService(CONFIG_URL));
    }

    private Mono<Void> wakeRequiredServices(String path) {

        if (path.startsWith("/user/")) {
            return wakeServiceAndWaitForRegistration(
                    AUTH_URL,
                    "AUTH-SERVICE"
            ).then(
                    wakeServiceAndWaitForRegistration(
                            USER_URL,
                            "USER-SERVICE"
                    )
            );
        }

        if (path.startsWith("/auth/")) {
            return wakeServiceAndWaitForRegistration(
                    AUTH_URL,
                    "AUTH-SERVICE"
            );
        }

        if (path.startsWith("/shift/")) {
            return wakeServiceAndWaitForRegistration(
                    AUTH_URL,
                    "AUTH-SERVICE"
            ).then(
                    wakeServiceAndWaitForRegistration(
                            SHIFT_URL,
                            "SHIFT-SERVICE"
                    )
            );
        }

        if (path.startsWith("/master/")) {
            return wakeServiceAndWaitForRegistration(
                    AUTH_URL,
                    "AUTH-SERVICE"
            ).then(
                    wakeServiceAndWaitForRegistration(
                            MASTER_URL,
                            "MASTER-SERVICE"
                    )
            );
        }

        if (path.startsWith("/common/")) {
            return wakeServiceAndWaitForRegistration(
                    AUTH_URL,
                    "AUTH-SERVICE"
            ).then(
                    wakeServiceAndWaitForRegistration(
                            SHIFT_URL,
                            "SHIFT-SERVICE"
                    )
            ).then(
                    wakeServiceAndWaitForRegistration(
                            COMMON_URL,
                            "COMMON-SERVICE"
                    )
            );
        }

        return Mono.empty();
    }

    private Mono<Void> wakeService(String serviceUrl) {

        return webClient
                .get()
                .uri(serviceUrl)
                .exchangeToMono(response -> response.releaseBody())
                .timeout(REQUEST_TIMEOUT)
                .onErrorResume(exception -> Mono.empty());
    }

    private Mono<Void> wakeServiceAndWaitForRegistration(
            String serviceUrl,
            String serviceId) {

        return wakeService(serviceUrl)
                .then(waitForRegistration(serviceId));
    }

    private Mono<Void> waitForEureka() {

        return pollUrl(
                EUREKA_URL + "/eureka/apps",
                MAX_ATTEMPTS
        );
    }

    private Mono<Void> waitForRegistration(
            String serviceId) {

        return pollUrl(
                EUREKA_URL + "/eureka/apps/" + serviceId,
                MAX_ATTEMPTS
        );
    }

    private Mono<Void> pollUrl(
            String url,
            int attemptsLeft) {

        return webClient
                .get()
                .uri(url)
                .exchangeToMono(response ->
                        response.releaseBody()
                                .thenReturn(
                                        response.statusCode()
                                                .is2xxSuccessful()
                                )
                )
                .timeout(REQUEST_TIMEOUT)
                .onErrorReturn(false)
                .flatMap(available -> {

                    if (available) {
                        return Mono.empty();
                    }

                    if (attemptsLeft <= 1) {
                        return Mono.error(
                                new IllegalStateException(
                                        "Service not available: " + url
                                )
                        );
                    }

                    return Mono.delay(RETRY_DELAY)
                            .then(
                                    pollUrl(
                                            url,
                                            attemptsLeft - 1
                                    )
                            );
                });
    }

    @Override
    public int getOrder() {
        return -100;
    }
}