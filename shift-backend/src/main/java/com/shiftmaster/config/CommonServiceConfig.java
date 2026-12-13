package com.shiftmaster.config;

import com.commonservice.service.ExcelService;
import com.commonservice.service.ExcelValidationService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CommonServiceConfig {

    @Bean
    public ExcelService excelService() {
        return new ExcelService();
    }

    @Bean
    public ExcelValidationService excelValidationService() {
        return new ExcelValidationService();
    }
}
