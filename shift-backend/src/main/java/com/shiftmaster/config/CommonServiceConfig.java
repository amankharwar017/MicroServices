
package com.shiftmaster.config;

import com.commonservice.service.ExcelService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CommonServiceConfig {

    @Bean
    public ExcelService excelService() {
        return new ExcelService();
    }
}
