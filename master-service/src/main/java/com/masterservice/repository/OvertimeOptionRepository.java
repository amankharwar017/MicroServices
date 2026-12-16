package com.masterservice.repository;

import com.masterservice.entity.OvertimeOption;
import com.masterservice.entity.QuestionOption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OvertimeOptionRepository extends JpaRepository<OvertimeOption, Long> {

    List<OvertimeOption> findAllByActiveTrue();

    List<QuestionOption> findByQuestion_IdInAndActiveTrueOrderByDisplayOrderAsc(List<Long> questionIds);
}