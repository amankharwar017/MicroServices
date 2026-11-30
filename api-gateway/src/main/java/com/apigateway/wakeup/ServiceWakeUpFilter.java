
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

    private static final Duration HTTP_TIMEOUT =
            Duration.ofSeconds(90);

    private static final Duration POLL_DELAY =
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

        return wakeService(
                EUREKA_URL,
                "/eureka/apps",
                null
        )
                .then(waitForEureka())
                .then(
                        wakeService(
                                CONFIG_URL,
                                "/user-service/default",
                                null
                        )
                );
    }

    private Mono<Void> wakeRequiredServices(String path) {

        // Login / Register / User APIs
        if (path.startsWith("/user/")) {
            return wakeService(
                    AUTH_URL,
                    "/auth/token",
                    "AUTH-SERVICE"
            )
                    .then(
                            wakeService(
                                    USER_URL,
                                    "/user/login",
                                    "USER-SERVICE"
                            )
                    );
        }

        // Auth APIs
        if (path.startsWith("/auth/")) {
            return wakeService(
                    AUTH_URL,
                    "/auth/token",
                    "AUTH-SERVICE"
            );
        }

        // Shift dropdown requires Master Service
        if (path.equals("/shift/dropdown-options")) {
            return wakeService(
                    AUTH_URL,
                    "/auth/token",
                    "AUTH-SERVICE"
            )
                    .then(
                            wakeService(
                                    MASTER_URL,
                                    "/dropdown/types",
                                    "MASTER-SERVICE"
                            )
                    )
                    .then(
                            wakeService(
                                    SHIFT_URL,
                                    "/shift/internal/validate",
                                    "SHIFT-SERVICE"
                            )
                    );
        }

        // Shift history requires User Service
        if (path.startsWith("/shift/history/")) {
            return wakeService(
                    AUTH_URL,
                    "/auth/token",
                    "AUTH-SERVICE"
            )
                    .then(
                            wakeService(
                                    USER_URL,
                                    "/user/login",
                                    "USER-SERVICE"
                            )
                    )
                    .then(
                            wakeService(
                                    SHIFT_URL,
                                    "/shift/internal/validate",
                                    "SHIFT-SERVICE"
                            )
                    );
        }

        // Other Shift APIs
        if (path.startsWith("/shift/")) {
            return wakeService(
                    AUTH_URL,
                    "/auth/token",
                    "AUTH-SERVICE"
            )
                    .then(
                            wakeService(
                                    SHIFT_URL,
                                    "/shift/internal/validate",
                                    "SHIFT-SERVICE"
                            )
                    );
        }

        // Master APIs
        if (path.startsWith("/master/")) {
            return wakeService(
                    AUTH_URL,
                    "/auth/token",
                    "AUTH-SERVICE"
            )
                    .then(
                            wakeService(
                                    MASTER_URL,
                                    "/dropdown/types",
                                    "MASTER-SERVICE"
                            )
                    );
        }

        // Common APIs -> Common Service -> Shift Service
        if (path.startsWith("/common/")) {
            return wakeService(
                    AUTH_URL,
                    "/auth/token",
                    "AUTH-SERVICE"
            )
                    .then(
                            wakeService(
                                    SHIFT_URL,
                                    "/shift/internal/validate",
                                    "SHIFT-SERVICE"
                            )
                    )
                    .then(
                            wakeService(
                                    COMMON_URL,
                                    "/common/shift/template",
                                    "COMMON-SERVICE"
                            )
                    );
        }

        return Mono.empty();
    }

    private Mono<Void> wakeService(
            String serviceUrl,
            String wakePath,
            String eurekaServiceId) {

        Mono<Void> wake = webClient
                .get()
                .uri(serviceUrl + wakePath)
                .exchangeToMono(response ->
                        response.releaseBody()
                )
                .timeout(HTTP_TIMEOUT)
                .onErrorResume(exception ->
                        Mono.empty()
                );

        if (eurekaServiceId == null) {
            return wake;
        }

        return wake.then(
                waitForRegistration(eurekaServiceId)
        );
    }

    private Mono<Void> waitForEureka() {

        return pollUrl(
                EUREKA_URL + "/eureka/apps",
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
                .timeout(HTTP_TIMEOUT)
                .onErrorReturn(false)
                .flatMap(available -> {

                    if (available) {
                        return Mono.empty();
                    }

                    if (attemptsLeft <= 1) {
                        return Mono.empty();
                    }

                    return Mono.delay(POLL_DELAY)
                            .then(
                                    pollUrl(
                                            url,
                                            attemptsLeft - 1
                                    )
                            );
                });
    }

    private Mono<Void> waitForRegistration(
            String serviceId) {

        return pollRegistration(
                serviceId,
                MAX_ATTEMPTS
        );
    }

    private Mono<Void> pollRegistration(
            String serviceId,
            int attemptsLeft) {

        return webClient
                .get()
                .uri(
                        EUREKA_URL +
                                "/eureka/apps/" +
                                serviceId
                )
                .header(
                        "Accept",
                        "application/json"
                )
                .exchangeToMono(response ->
                        response.releaseBody()
                                .thenReturn(
                                        response.statusCode()
                                                .is2xxSuccessful()
                                )
                )
                .timeout(HTTP_TIMEOUT)
                .onErrorReturn(false)
                .flatMap(registered -> {

                    if (registered) {
                        return Mono.empty();
                    }

                    if (attemptsLeft <= 1) {
                        return Mono.empty();
                    }

                    return Mono.delay(POLL_DELAY)
                            .then(
                                    pollRegistration(
                                            serviceId,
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
