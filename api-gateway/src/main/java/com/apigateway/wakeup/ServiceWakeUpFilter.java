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

    private static final Duration WAKE_TIMEOUT =
            Duration.ofSeconds(10);

    private static final Duration POLL_TIMEOUT =
            Duration.ofSeconds(5);

    private static final Duration RETRY_DELAY =
            Duration.ofSeconds(2);

    private static final int MAX_ATTEMPTS = 45;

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

    /**
     * Wake Eureka first.
     * Gateway has local configuration, so Config Server
     * does not have to be available for Gateway startup.
     */
    private Mono<Void> wakeInfrastructure() {

        return wakeAndWaitForHttp(EUREKA_URL)
                .then(wakeAndWaitForHttp(CONFIG_URL));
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

    /**
     * Sends a request to Render to wake the service.
     *
     * Any HTTP response means the Render service is reachable.
     * We do not require 2xx here because a service may return
     * 404/401/etc. on its root URL while still being fully alive.
     */
    private Mono<Void> wakeService(String serviceUrl) {

        return webClient
                .get()
                .uri(serviceUrl)
                .exchangeToMono(response ->
                        response.releaseBody()
                )
                .timeout(WAKE_TIMEOUT)
                .onErrorResume(exception -> Mono.empty());
    }

    /**
     * Wake the service and then wait until its Eureka
     * registration is available.
     */
    private Mono<Void> wakeServiceAndWaitForRegistration(
            String serviceUrl,
            String serviceId) {

        return wakeService(serviceUrl)
                .then(waitForRegistration(serviceId));
    }

    /**
     * Wake infrastructure service and wait until it actually
     * responds to HTTP.
     */
    private Mono<Void> wakeAndWaitForHttp(String serviceUrl) {

        return wakeService(serviceUrl)
                .then(waitForHttp(serviceUrl, MAX_ATTEMPTS));
    }

    /**
     * Wait until Eureka/Config/other infrastructure service
     * starts responding.
     *
     * HTTP status does not matter here. A response itself means
     * the Render container is awake.
     */
    private Mono<Void> waitForHttp(
            String url,
            int attemptsLeft) {

        return webClient
                .get()
                .uri(url)
                .exchangeToMono(response ->
                        response.releaseBody()
                                .thenReturn(true)
                )
                .timeout(POLL_TIMEOUT)
                .onErrorReturn(false)
                .flatMap(available -> {

                    if (available) {
                        return Mono.empty();
                    }

                    if (attemptsLeft <= 1) {
                        return Mono.error(
                                new IllegalStateException(
                                        "Infrastructure service did not become available: "
                                                + url
                                )
                        );
                    }

                    return Mono.delay(RETRY_DELAY)
                            .then(
                                    waitForHttp(
                                            url,
                                            attemptsLeft - 1
                                    )
                            );
                });
    }

    private Mono<Void> waitForRegistration(
            String serviceId) {

        return pollRegistration(
                EUREKA_URL + "/eureka/apps/" + serviceId,
                serviceId,
                MAX_ATTEMPTS
        );
    }

    /**
     * Wait specifically for the service to appear in Eureka.
     *
     * This is required because User Service uses:
     *
     * @FeignClient(name = "auth-service")
     *
     * so Auth Service must be registered in Eureka before
     * User Service can generate the token.
     */
    private Mono<Void> pollRegistration(
            String url,
            String serviceId,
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
                .timeout(POLL_TIMEOUT)
                .onErrorReturn(false)
                .flatMap(registered -> {

                    if (registered) {
                        return Mono.empty();
                    }

                    if (attemptsLeft <= 1) {
                        return Mono.error(
                                new IllegalStateException(
                                        serviceId
                                                + " is not registered in Eureka: "
                                                + url
                                )
                        );
                    }

                    return Mono.delay(RETRY_DELAY)
                            .then(
                                    pollRegistration(
                                            url,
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