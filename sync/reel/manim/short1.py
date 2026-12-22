from manim import *

config.pixel_width, config.pixel_height = 1080, 1920
config.frame_width, config.frame_height = 9, 16
config.frame_rate = 30
config.background_color = "#f8f4ef"

RED, NAVY, YEL, TXT, MUTED, LINE = "#c03f3f", "#073756", "#fdc108", "#1c1414", "#6b5a5a", "#e8ded6"
KR = "Noto Sans CJK KR"


def kr(s, size=36, color=TXT, weight=BOLD):
    return Text(s, font=KR, font_size=size, color=color, weight=weight)


def mx(s, size=64, color=TXT):
    return MathTex(s, font_size=size, color=color)


class Short1(Scene):
    def construct(self):
        # 머리띠
        tag = kr("중3 · 곱셈공식의 변형", 30, "#ffffff")
        pill = RoundedRectangle(corner_radius=0.3, width=tag.width + 0.8, height=0.7,
                                fill_color=RED, fill_opacity=1, stroke_width=0)
        head = VGroup(pill, tag).move_to(UP * 5.7)
        foot = kr("루멘수학  |  옥길동 수학학원", 26, MUTED, MEDIUM).move_to(DOWN * 6.4)

        # 문제
        hook = kr("10초 안에 풀 수 있나요?", 50, NAVY).move_to(UP * 4.75)
        cond = mx(r"x+\frac{1}{x}=3", 76)
        ask = mx(r"x^{2}+\frac{1}{x^{2}}=\ ?", 76, RED)
        prob = VGroup(cond, ask).arrange(DOWN, buff=0.5)
        card = RoundedRectangle(corner_radius=0.35, width=7.6, height=prob.height + 1.1,
                                fill_color="#ffffff", fill_opacity=1, stroke_color=LINE, stroke_width=3)
        box = VGroup(card, prob).move_to(UP * 1.7)

        self.play(FadeIn(head, shift=DOWN * 0.3), FadeIn(foot), run_time=0.5)
        self.play(Write(hook), run_time=0.8)
        self.play(FadeIn(card), Write(cond), run_time=1.0)
        self.play(Write(ask), run_time=1.0)
        self.wait(1.2)

        # 흔한 실수
        wrong = mx(r"3^{2}=9\ ?", 72, MUTED).move_to(DOWN * 2.2)
        self.play(FadeIn(wrong, shift=UP * 0.3), run_time=0.5)
        cross = Cross(wrong, stroke_color=RED, stroke_width=10)
        self.play(Create(cross), run_time=0.4)
        trap = kr("가운데 항이 숨어 있어요", 38, RED).next_to(wrong, DOWN, buff=0.5)
        self.play(FadeIn(trap), run_time=0.4)
        self.wait(1.0)
        self.play(FadeOut(wrong, cross, trap), run_time=0.4)

        # 풀이
        new_hook = kr("양변을 제곱합니다", 50, NAVY).move_to(hook)
        self.play(Transform(hook, new_hook), run_time=0.5)

        s1 = mx(r"\left(x+\frac{1}{x}\right)^{2}=3^{2}", 64).move_to(DOWN * 1.5)
        self.play(Write(s1), run_time=1.2)
        self.wait(0.5)

        s2 = MathTex(r"x^{2}", r"+", r"2", r"+", r"\frac{1}{x^{2}}", r"=", r"9",
                     font_size=64, color=TXT).move_to(DOWN * 3.1)
        self.play(Write(s2), run_time=1.3)
        ring = SurroundingRectangle(s2[2], color=YEL, buff=0.14, stroke_width=8, corner_radius=0.1)
        why = MathTex(r"2\cdot x\cdot \frac{1}{x}=2", font_size=46, color=NAVY).next_to(s2, DOWN, buff=0.55)
        self.play(Create(ring), run_time=0.4)
        self.play(FadeIn(why, shift=UP * 0.2), run_time=0.5)
        self.wait(1.3)

        s3 = MathTex(r"x^{2}+\frac{1}{x^{2}}", r"=", r"7", font_size=84, color=RED).move_to(DOWN * 4.9)
        self.play(FadeOut(why, ring), run_time=0.3)
        self.play(Write(s3), run_time=1.0)
        self.play(Indicate(s3[2], color=RED, scale_factor=1.5), run_time=0.8)
        self.play(Transform(ask, mx(r"x^{2}+\frac{1}{x^{2}}=7", 76, RED).move_to(ask)), run_time=0.6)
        self.wait(1.0)

        # 아하 포인트
        self.play(FadeOut(hook, s1, s2, s3), run_time=0.4)
        aha_t = kr("아하 포인트", 34, NAVY)
        aha_bg = RoundedRectangle(corner_radius=0.3, width=aha_t.width + 0.8, height=0.75,
                                  fill_color=YEL, fill_opacity=1, stroke_width=0)
        aha = VGroup(aha_bg, aha_t).move_to(DOWN * 1.5)
        l1 = kr("합이 주어지면 제곱부터", 48, TXT).move_to(DOWN * 2.8)
        l2 = mx(r"x^{2}+\frac{1}{x^{2}}=\left(x+\frac{1}{x}\right)^{2}-2", 54, NAVY).move_to(DOWN * 4.4)
        self.play(FadeIn(aha, scale=0.8), run_time=0.4)
        self.play(Write(l1), run_time=0.8)
        self.play(Write(l2), run_time=1.3)
        self.wait(2.5)
