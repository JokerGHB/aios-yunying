#!/usr/bin/env python3
"""文章选项状态机；输出供AI宿主/界面渲染的JSON，本脚本本身不创建弹窗。"""
import argparse
import json
from pathlib import Path

STEPS = [
    {'id': 'word_count_range', 'number': '01', 'title': '文章字数选择',
     'options': [{'value': '500-800', 'label': '500–800字'},
                 {'value': '1000-1500', 'label': '1000–1500字'},
                 {'value': '2000-3000', 'label': '2000–3000字'}]},
    {'id': 'ai_image_prompts', 'number': '02', 'title': '是否需要AI配图建议及提示词？',
     'description': '包含正文配图与封面方案；只提供提示词，不生成图片。',
     'options': [{'value': 'yes', 'label': '是'}, {'value': 'no', 'label': '否'}]},
    {'id': 'theme', 'number': '03', 'title': '选择文章配色风格',
     'options': [{'value': 'onlygreen', 'label': '只此青绿', 'description': '适合主题：文化叙事'},
                 {'value': 'green-fishing', 'label': '摸鱼绿', 'description': '适合主题：教程清单'},
                 {'value': 'red-white', 'label': '红白色系', 'description': '适合主题：深度观点'},
                 {'value': 'graphite-minimal', 'label': '石墨极简风', 'description': '适合主题：科技评论'},
                 {'value': '留白禅意', 'label': '留白禅意风', 'description': '适合主题：深度随笔'},
                 {'value': 'green-review', 'label': '摸鱼票据风', 'description': '适合主题：测评对比'},
                 {'value': 'olive-notes', 'label': '橄榄手记', 'description': '适合主题：案例复盘'},
                 {'value': 'silver-blue', 'label': '银蓝智识', 'description': '适合主题：方法论连载'},
                 {'value': 'deep-blue-tech', 'label': '深蓝科技', 'description': '适合主题：联合方案'},
                 {'value': 'theme-mist-slate', 'label': '雾霭蓝灰', 'description': '适合主题：行业方法论、白皮书、企业端观点'},
                 {'value': 'theme-cinnabar-paper', 'label': '朱砂宣纸', 'description': '适合主题：品牌故事、文化叙事、年度总结'},
                 {'value': 'theme-electric-indigo', 'label': '电光靛黄', 'description': '适合主题：产品发布、活动、面向消费者'},
                 {'value': 'theme-dusty-rose', 'label': '豆沙玫瑰', 'description': '适合主题：人物访谈、生活方式、品牌温度'},
                 {'value': 'theme-tundra-clay', 'label': '苔原土褐', 'description': '适合主题：环境、社会与治理、农业制造、产研记录'},
                 {'value': 'theme-dusty-plum', 'label': '雾紫文艺', 'description': '适合主题：艺术设计、随笔、专栏'},
                 {'value': 'theme-cyber-neon', 'label': '赛博朋克', 'description': '适合主题：极客发布、人工智能产品、开发者内容'},
                 {'value': 'theme-sakura', 'label': '樱花粉白', 'description': '适合主题：生活方式、女性向、教育亲子'}]},
]


def start(topic):
    if not isinstance(topic, str) or not topic.strip():
        raise ValueError('请先提供文章主题')
    return {'schema_version': 1, 'user_theme': topic.strip(), 'input_mode': 'topic', 'answers': {}}


RECOMMENDATION_RULES = {
    'green-review': ('测评', '评测', '对比', '横评', '选购', '体验报告'),
    '留白禅意': ('深度随笔', '随笔', '思考', '人生感悟', '内心'),
    'theme-cyber-neon': ('极客', '开发者', '编程', '开源', 'AI产品', '人工智能产品', '技术发布'),
    'theme-sakura': ('生活方式', '女性', '亲子', '育儿', '家庭教育', '校园'),
    'theme-electric-indigo': ('产品发布', '新品', '发布会', '活动', '消费产品', '面向消费者'),
    'theme-mist-slate': ('白皮书', '行业方法论', 'B端', '企业服务', '产业分析'),
    'theme-cinnabar-paper': ('品牌故事', '文化叙事', '年度总结', '传统文化'),
    'theme-dusty-rose': ('人物访谈', '访谈', '生活方式', '品牌温度'),
    'theme-tundra-clay': ('ESG', '农业', '制造业', '产研', '可持续'),
    'theme-dusty-plum': ('艺术', '设计', '文学', '专栏', '美学'),
    'olive-notes': ('案例复盘', '复盘', '项目总结', '案例分析'),
    'deep-blue-tech': ('联合方案', '解决方案', '合作方案', '企业方案'),
    'onlygreen': ('历史文化', '非遗', '文化故事', '博物馆'),
    'red-white': ('深度观点', '行业观察', '评论', '喜报', '获奖', '庆祝'),
    'graphite-minimal': ('科技评论', '技术评论', '研究报告', '专业观点', '研究', '专业分析', '技术', '商业分析', '科技趋势', '科技产品'),
    'green-fishing': ('教程', '操作指南', '清单', '工具推荐', '学习方法', '效率', '职场技能', '工作流程'),
    'silver-blue': ('人工智能', '数码', '方法论', '知识体系', '教程连载', '系列课程'),
}


def recommendations(topic):
    options = STEPS[2]['options']
    matches = []
    for index, option in enumerate(options):
        keywords = RECOMMENDATION_RULES.get(option['value'], ())
        hits = [keyword for keyword in keywords if keyword.casefold() in topic.casefold()]
        if hits:
            matches.append((len(hits), index, option, hits[0]))
    matches.sort(key=lambda item: (-item[0], item[1]))
    # Five choices by default; six when at least six styles match the topic.
    limit = 6 if len(matches) >= 6 else 5
    result = [dict(option, reason='主题包含“{}”，与该风格定位相符'.format(keyword))
              for _, _, option, keyword in matches[:limit]]
    selected = {item['value'] for item in result}
    by_value = {option['value']: option for option in options}
    # Add adjacent styles before general alternatives, without claiming keyword matches.
    related = {
        'green-fishing': ('silver-blue', 'olive-notes', 'theme-mist-slate', 'green-review'),
        'silver-blue': ('theme-mist-slate', 'deep-blue-tech', 'olive-notes', 'graphite-minimal'),
        'theme-cyber-neon': ('theme-electric-indigo', 'deep-blue-tech', 'silver-blue', 'graphite-minimal'),
        'theme-electric-indigo': ('theme-cyber-neon', 'deep-blue-tech', 'green-review', 'silver-blue'),
        'theme-cinnabar-paper': ('onlygreen', 'theme-dusty-plum', '留白禅意', 'theme-tundra-clay'),
        'onlygreen': ('theme-cinnabar-paper', 'theme-tundra-clay', '留白禅意', 'theme-dusty-plum'),
        'theme-sakura': ('theme-dusty-rose', '留白禅意', 'theme-dusty-plum', 'olive-notes'),
        'theme-dusty-rose': ('theme-sakura', 'theme-dusty-plum', '留白禅意', 'onlygreen'),
        '留白禅意': ('theme-dusty-plum', 'theme-cinnabar-paper', 'theme-dusty-rose', 'theme-tundra-clay'),
        'theme-dusty-plum': ('留白禅意', 'theme-cinnabar-paper', 'theme-dusty-rose', 'onlygreen'),
        'theme-tundra-clay': ('onlygreen', 'olive-notes', 'theme-mist-slate', 'theme-cinnabar-paper'),
        'green-review': ('green-fishing', 'silver-blue', 'theme-electric-indigo', 'olive-notes'),
        'olive-notes': ('theme-mist-slate', 'silver-blue', 'theme-tundra-clay', 'graphite-minimal'),
    }
    candidates = []
    for item in result:
        candidates.extend(related.get(item['value'], ()))
    candidates.extend(('theme-mist-slate', 'silver-blue', 'olive-notes',
                       'theme-cinnabar-paper', 'theme-dusty-rose', 'graphite-minimal'))
    for value in candidates:
        if len(result) >= limit:
            break
        if value not in selected:
            option = by_value[value]
            result.append(dict(option, reason='备选方向：' + option['description']))
            selected.add(value)
    return result


def next_step(state):
    answers = state.get('answers', {})
    for step in STEPS:
        if step['id'] not in answers:
            step = dict(step)
            if step['id'] == 'theme':
                step['recommendations'] = recommendations(state.get('user_theme', ''))
            return step
    return None


def choose(state, value):
    step = next_step(state)
    if step is None:
        raise ValueError('三步已完成，请开始写作或重新开始选择')
    if value not in {option['value'] for option in step['options']}:
        raise ValueError('当前步骤{}只接受：{}'.format(step['number'], '、'.join(option['label'] for option in step['options'])))
    state = dict(state, answers=dict(state['answers']))
    state['answers'][step['id']] = (value == 'yes') if step['id'] == 'ai_image_prompts' else value
    return state


def choose_many(state, values):
    if not isinstance(values, dict) or not values:
        raise ValueError('请提供包含选择项的 JSON 对象')
    steps = {step['id']: step for step in STEPS}
    answers = dict(state.get('answers', {}))
    for key, value in values.items():
        if key not in steps:
            raise ValueError('未知选择项：{}'.format(key))
        step = steps[key]
        if key == 'ai_image_prompts' and isinstance(value, bool):
            value = 'yes' if value else 'no'
        if value not in [option['value'] for option in step['options']]:
            raise ValueError('{}只接受：{}'.format(step['title'], '、'.join(option['label'] for option in step['options'])))
        answers[key] = (value == 'yes') if key == 'ai_image_prompts' else value
    return dict(state, answers=answers)


def request(state):
    if next_step(state) is not None:
        raise ValueError('尚未完成三步选择，不能开始生成文章')
    return {'user_theme': state['user_theme'], 'input_mode': 'topic', **state['answers']}


def response(state):
    pending = [dict(step) for step in STEPS if step['id'] not in state.get('answers', {})]
    for step in pending:
        if step['id'] == 'theme':
            step['recommendations'] = recommendations(state.get('user_theme', ''))
    if pending:
        return {'status': 'awaiting_selection', 'step': pending[0], 'steps': pending}
    return {'status': 'ready_to_write', 'request': request(state)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--state', type=Path, required=True)
    actions = parser.add_subparsers(dest='action', required=True)
    begin = actions.add_parser('start')
    begin.add_argument('topic')
    answer = actions.add_parser('choose')
    answer.add_argument('value')
    batch = actions.add_parser('choose-many')
    batch.add_argument('values', help='JSON object keyed by choice ID')
    actions.add_parser('status')
    args = parser.parse_args()
    try:
        if args.action == 'start':
            if args.state.exists():
                raise ValueError('状态文件已存在，请为新文章使用新的状态路径')
            state = start(args.topic)
        else:
            state = json.loads(args.state.read_text(encoding='utf-8'))
            if args.action == 'choose':
                state = choose(state, args.value)
            elif args.action == 'choose-many':
                state = choose_many(state, json.loads(args.values))
        if args.action != 'status':
            args.state.parent.mkdir(parents=True, exist_ok=True)
            args.state.write_text(json.dumps(state, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(json.dumps(response(state), ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.exit(1, '选择失败：{}\n'.format(exc))


if __name__ == '__main__':
    main()
