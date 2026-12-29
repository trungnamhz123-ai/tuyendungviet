import 'package:flutter/material.dart';
import '../core/constants/app_colors.dart';

class AiMatchBadge extends StatelessWidget {
  final int matchScore;
  final bool compact;

  const AiMatchBadge({
    super.key,
    required this.matchScore,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) {
    final bool isHighScore = matchScore >= 90;
    final Color badgeColor = isHighScore ? AppColors.aiPurple : AppColors.primary;

    if (compact) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [
              badgeColor.withOpacity(0.15),
              AppColors.aiPink.withOpacity(0.12),
            ],
          ),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: badgeColor.withOpacity(0.4),
            width: 1,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.auto_awesome, size: 12, color: badgeColor),
            const SizedBox(width: 4),
            Text(
              'AI: $matchScore%',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: badgeColor,
              ),
            ),
          ],
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            badgeColor.withOpacity(0.12),
            AppColors.aiPink.withOpacity(0.08),
          ],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: badgeColor.withOpacity(0.35),
          width: 1,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.auto_awesome, size: 14, color: badgeColor),
          const SizedBox(width: 6),
          Text(
            'Phù hợp AI $matchScore%',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: badgeColor,
            ),
          ),
        ],
      ),
    );
  }
}

