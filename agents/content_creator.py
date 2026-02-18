"""
Content Creator Agent - סוכן יצירת תוכן שיווקי לסזורה
"""

import anthropic

from config.brand_config import BRAND, CONTENT_TYPES
from prompts.content_creator import SYSTEM_PROMPT, CONTENT_PROMPT


class ContentCreatorAgent:
    """סוכן ליצירת תוכן שיווקי עבור סזורה"""

    def __init__(self):
        self.client = anthropic.Anthropic()
        self.model = "claude-sonnet-4-5-20250929"
        self.system_prompt = self._build_system_prompt()

    def _build_system_prompt(self) -> str:
        return SYSTEM_PROMPT.format(
            brand_description=BRAND["description"],
            target_audience="\n".join(f"- {a}" for a in BRAND["target_audience"]),
            key_values="\n".join(f"- {v}" for v in BRAND["key_values"]),
            tone_of_voice=BRAND["tone_of_voice"],
        )

    def _get_platform_guidelines(self, platform: str) -> str:
        guidelines = {
            "linkedin": "מקצועי, 1300 תווים מקסימום, האשטגים רלוונטיים, פנייה לקהל B2B",
            "instagram": "ויזואלי, עד 2200 תווים, 20-30 האשטגים, אימוג'ים, שורות קצרות",
            "facebook": "שיחתי, ללא הגבלת אורך אך עדיף קצר, שאלות לקהל, שיתוף חוויות",
            "twitter": "עד 280 תווים, חד וחכם, האשטג אחד-שניים, קישור אם רלוונטי",
            "blog": "מאמר מעמיק, 800-1500 מילים, כותרות משנה, SEO מותאם",
            "newsletter": "פרסונלי, סיכום עדכונים, ערך מוסף, קריאה לפעולה ברורה",
        }
        return guidelines.get(platform, "תוכן מקצועי ומותאם לפלטפורמה")

    def create_content(
        self,
        content_type: str,
        topic: str,
        platform: str,
        additional_instructions: str = "",
    ) -> str:
        """יצירת תוכן שיווקי"""

        user_prompt = CONTENT_PROMPT.format(
            content_type=content_type,
            topic=topic,
            platform=platform,
            additional_instructions=(
                f"הנחיות נוספות: {additional_instructions}"
                if additional_instructions
                else ""
            ),
            platform_guidelines=self._get_platform_guidelines(platform),
        )

        response = self.client.messages.create(
            model=self.model,
            max_tokens=2048,
            system=self.system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
        )

        return response.content[0].text

    def brainstorm_ideas(self, topic: str, count: int = 5) -> str:
        """סיעור מוחות לרעיונות תוכן"""

        prompt = (
            f"צור {count} רעיונות יצירתיים לתוכן שיווקי עבור סזורה בנושא: {topic}\n\n"
            "לכל רעיון ציין:\n"
            "1. כותרת מוצעת\n"
            "2. סוג התוכן (פוסט/מאמר/סרטון וכו')\n"
            "3. פלטפורמה מומלצת\n"
            "4. תיאור קצר של הרעיון\n"
        )

        response = self.client.messages.create(
            model=self.model,
            max_tokens=2048,
            system=self.system_prompt,
            messages=[{"role": "user", "content": prompt}],
        )

        return response.content[0].text

    def adapt_content(self, original_content: str, target_platform: str) -> str:
        """התאמת תוכן קיים לפלטפורמה אחרת"""

        prompt = (
            f"התאם את התוכן הבא לפלטפורמת {target_platform}:\n\n"
            f"תוכן מקורי:\n{original_content}\n\n"
            f"הנחיות לפלטפורמה: {self._get_platform_guidelines(target_platform)}"
        )

        response = self.client.messages.create(
            model=self.model,
            max_tokens=2048,
            system=self.system_prompt,
            messages=[{"role": "user", "content": prompt}],
        )

        return response.content[0].text

    @staticmethod
    def list_content_types() -> list[str]:
        return CONTENT_TYPES

    @staticmethod
    def list_platforms() -> list[str]:
        return list(BRAND["social_media"].keys()) + ["blog", "newsletter"]
