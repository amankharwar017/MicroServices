
package com.masterservice.repository;

import com.masterservice.entity.FeedbackInvitation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FeedbackInvitationRepository extends JpaRepository<FeedbackInvitation, Long> {

    Optional<FeedbackInvitation> findBySecureToken(String secureToken);
}
