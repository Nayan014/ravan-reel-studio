import copy
import json
import shutil
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import reel_workflow as rw


class CombinedReelTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(dir=rw.STUDIO/'outputs')
        self.folder=Path(self.temp.name)
        for name in ['raw','assets','working']: (self.folder/name).mkdir()
        source=self.folder/'raw/1.mp4'; source.write_bytes(b'source media fixture')
        self.plan={'version':1,'slug':'test','title':'Test reel','style':'flat','palette':'clay',
                   'visual_selection':'Use the clean shot without effects.',
                   'shots':[{'id':'01','source':'1.mp4','source_sha256':rw.digest(source),
                     'clip':[0,2],'say':'Build with AI.','words':[
                         {'text':'Build','start':0.1,'end':0.5},
                         {'text':'with','start':0.6,'end':0.8},
                         {'text':'AI.','start':0.9,'end':1.2}],
                     'caption_pages':['Build with','AI.'],'text_confirmed':True,
                     'layout':'full','focus':[0.5,0.4],
                     'effects':{'status':'none','effects':[]},'remotion':{'status':'none'}}]}
        self.probe=patch.object(rw,'probe',return_value={'duration':2,'has_audio':True})
        self.probe.start(); self.addCleanup(self.probe.stop)
        rw.write_json(self.folder/'plan.json',self.plan)
    def tearDown(self): self.temp.cleanup()
    def validate(self): return rw.validate(self.folder,self.plan)
    def test_valid_clean_scene(self): self.validate()
    def test_project_lighting_applies_before_graphics_and_can_be_disabled(self):
        self.plan['lighting']={'preset':'natural-studio'}
        self.validate()  # A scene without effects may still have lighting.
        shot=self.plan['shots'][0]
        self.assertEqual(rw.effects_for(self.folder,shot,self.plan)[0]['effect'],'studio-light')
        shot['effects']={'status':'selected','effects':[{'id':'punch-in','start':0,'end':2,'options':{}}]}
        self.assertEqual([e['effect'] for e in rw.effects_for(self.folder,shot,self.plan)],['studio-light','punch-in'])
        shot['lighting']={'preset':'adaptive-studio'}
        self.assertEqual(rw.effects_for(self.folder,shot,self.plan)[0]['preset'],'adaptive-studio')
        self.assertIn('Shot lighting override · adaptive-studio',rw.make_html(self.folder,self.plan).read_text())
        shot['lighting']=None
        self.assertEqual([e['effect'] for e in rw.effects_for(self.folder,shot,self.plan)],['punch-in'])
        self.validate()
    def test_invalid_lighting_is_rejected_before_render(self):
        self.plan['lighting']={'preset':'unknown'}
        with self.assertRaisesRegex(ValueError,'natural-studio'):self.validate()
    def test_pending_visuals_block_preview(self):
        self.plan['shots'][0]['effects']['status']='pending'
        with self.assertRaisesRegex(ValueError,'pending'): self.validate()
    def test_unverified_speech_blocks_preview(self):
        self.plan['shots'][0]['text_confirmed']=False
        with self.assertRaisesRegex(ValueError,'transcript'): self.validate()
    def test_captions_must_match_actual_speech(self):
        self.plan['shots'][0]['caption_pages']=['Invented words']
        with self.assertRaisesRegex(ValueError,'Caption'): self.validate()
    def test_changed_source_is_rejected(self):
        (self.folder/'raw/1.mp4').write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError,'source changed'): self.validate()
    def test_effect_timing_relative_to_trim(self):
        self.plan['shots'][0]['effects']={'status':'selected','effects':[{'id':'spotlight','start':1,'end':3}]}
        with self.assertRaisesRegex(ValueError,'inside'): self.validate()
    def test_effect_options_are_checked_and_migrated_effects_need_review(self):
        shot=self.plan['shots'][0]
        shot['effects']={'status':'selected','effects':[{'id':'word-behind','start':0,'end':1,'options':{}}]}
        with self.assertRaisesRegex(ValueError,'set text'): self.validate()
        shot['effects']['effects'][0].update(options={'text':'AI'},needs_review=True)
        with self.assertRaisesRegex(ValueError,'needs_review'): self.validate()
        del shot['effects']['effects'][0]['needs_review']
        self.validate()
    def test_plans_with_the_earlier_effects_move_to_the_current_ones(self):
        shot=copy.deepcopy(self.plan['shots'][0]); del shot['effects']
        shot['vibha']={'status':'selected','effects':[
            {'id':6,'start':0,'end':1,'options':{'text':'BUILD','color':'#ff0000','font':'serif'}},
            {'id':4,'start':1,'end':2}]}
        plan={**self.plan,'shots':[shot]}
        rw.write_json(self.folder/'plan.json',plan)
        with patch.object(rw,'project',return_value=self.folder):
            _,loaded=rw.plan_at('test')
        moved=loaded['shots'][0]
        self.assertNotIn('vibha',moved)
        self.assertEqual(moved['effects']['status'],'selected')
        self.assertEqual(moved['effects']['effects'],[{'id':'word-behind','name':'word-behind','start':0,'end':1,
            'options':{'text':'BUILD','colour':'#ff0000'},'migrated_from':6}])   # font choice differs: dropped
        self.assertEqual(moved['effects']['migration'],['#6 became word-behind','#4 has no counterpart in the current effects'])
        shot['vibha']={'status':'selected','effects':[{'id':4,'start':0,'end':1}]}
        rw.write_json(self.folder/'plan.json',plan)
        with patch.object(rw,'project',return_value=self.folder):
            _,loaded=rw.plan_at('test')
        self.assertEqual(loaded['shots'][0]['effects']['status'],'pending')   # nothing carried over: choose again
    def test_full_graphic_cannot_hide_selected_effect(self):
        shot=self.plan['shots'][0]; shot['layout']='graphic'
        shot['effects']={'status':'selected','effects':[{'id':'spotlight','start':0,'end':1}]}
        shot['remotion']={'status':'selected','scene':'Statement','props':{'text':'BUILD'}}
        with self.assertRaisesRegex(ValueError,'hidden'): self.validate()
    def test_camera_effect_does_not_double_punch(self):
        shot=self.plan['shots'][0]; shot['layout']='punch'
        shot['effects']={'status':'selected','effects':[{'id':'punch-in','start':0,'end':1}]}
        with self.assertRaisesRegex(ValueError,'double zoom'): self.validate()
    def test_screenshot_needs_actual_asset(self):
        shot=self.plan['shots'][0]; shot['layout']='graphic'
        shot['remotion']={'status':'selected','scene':'Screenshot','props':{'src':'assets/missing.png'}}
        with self.assertRaisesRegex(ValueError,'existing files'): self.validate()
    def test_assets_cannot_escape_project(self):
        with self.assertRaisesRegex(ValueError,'assets'): rw.asset(self.folder,'../outside.png')
    def reviewed(self):
        png=self.folder/'frame.png'; png.write_bytes(b'actual fixture frame')
        review=self.folder/'review.html'; review.write_text('Reviewed scene')
        record={'inputs':rw.input_hash(self.folder),'files':[str(png),str(review)],'review':str(review)}
        record['id']=rw.preview_digest(record)
        rw.write_json(self.folder/'preview.json',record)
        rw.write_json(self.folder/'approval.json',{'preview_id':record['id'],'message':'Approve fixture'})
    def test_render_requires_actual_preview_approval(self):
        with self.assertRaisesRegex(ValueError,'No approval'): rw.approval_check(self.folder)
    def test_current_approved_revision_is_accepted(self):
        self.reviewed(); rw.approval_check(self.folder)
    def test_plan_change_invalidates_approval(self):
        self.reviewed(); self.plan['title']='Revised'; rw.write_json(self.folder/'plan.json',self.plan)
        with self.assertRaisesRegex(ValueError,'No approval'): rw.approval_check(self.folder)
    def test_visual_text_edit_invalidates_approval(self):
        self.reviewed()
        self.plan['shots'][0]['text_layers']=[{'id':'headline','text':'BUILD','color':'#ffffff','fontSize':72,'x':.08,'y':.15}]
        rw.write_json(self.folder/'plan.json',self.plan)
        with self.assertRaisesRegex(ValueError,'No approval'): rw.approval_check(self.folder)
    def test_preview_image_change_invalidates_approval(self):
        self.reviewed(); (self.folder/'frame.png').write_bytes(b'changed preview')
        with self.assertRaisesRegex(ValueError,'No approval'): rw.approval_check(self.folder)
    def test_asset_change_invalidates_approval(self):
        self.reviewed(); (self.folder/'assets/screen.png').write_bytes(b'new screenshot')
        with self.assertRaisesRegex(ValueError,'No approval'): rw.approval_check(self.folder)
    def test_prepared_video_change_invalidates_approval(self):
        self.reviewed()
        prepared=self.folder/'working/normalized.mp4'; prepared.write_bytes(b'prepared video')
        record=rw.read_json(self.folder/'preview.json'); record['media_files']=[str(prepared)]
        record['id']=rw.preview_digest(record)
        rw.write_json(self.folder/'preview.json',record)
        rw.write_json(self.folder/'approval.json',{'preview_id':record['id']})
        prepared.write_bytes(b'changed prepared video')
        with self.assertRaisesRegex(ValueError,'No approval'): rw.approval_check(self.folder)
    def test_html_has_takes_and_one_integrated_table(self):
        output=rw.make_html(self.folder,self.plan)
        content=output.read_text()
        self.assertEqual(content.count('<table>'),1)
        for value in ['Take 01','What I say','CC on screen','Effects','Build with AI.']:
            self.assertIn(value,content)
    def test_generated_review_can_be_reimported_as_script(self):
        output=rw.make_html(self.folder,self.plan)
        parser=rw.ScriptLines(); parser.feed(output.read_text())
        self.assertEqual(parser.lines,['Build with AI.'])
    def test_html_explains_framing_and_take_join(self):
        second=copy.deepcopy(self.plan['shots'][0]); second.update(id='02',layout='punch',join_note='Use a closer crop for this take.')
        self.plan['shots'].append(second)
        content=rw.make_html(self.folder,self.plan).read_text()
        self.assertIn('closer crop',content)
        self.assertIn('Edit join:',content)
        self.assertIn('Use a closer crop for this take.',content)
    def test_graphic_review_uses_plain_text_instead_of_json(self):
        shot=self.plan['shots'][0]; shot['layout']='graphic'
        shot['remotion']={'status':'selected','scene':'Statement','props':{'text':'BUILD WITH AI'}}
        content=rw.make_html(self.folder,self.plan).read_text()
        self.assertIn('Text: BUILD WITH AI',content)
        self.assertNotIn('&quot;text&quot;:',content)
    def test_suggested_reference_does_not_select_the_effect(self):
        shot=self.plan['shots'][0]
        shot['effects']={'status':'pending','effects':[],
                       'suggestions':[{'id':'slow-push','title':'Gentle option','reason':'A subtle opening.'}]}
        content=rw.make_html(self.folder,self.plan).read_text()
        self.assertIn('Gentle option · slow-push',content)
        self.assertIn('Sample · not applied',content)
        with self.assertRaisesRegex(ValueError,'pending'): self.validate()
    def test_hyperframes_project_cannot_silently_use_remotion_preview(self):
        self.plan['renderer']='hyperframes';rw.write_json(self.folder/'plan.json',self.plan)
        with patch.object(rw,'project',return_value=self.folder):
            with self.assertRaisesRegex(ValueError,'Hyperframes'): rw.preview('test')
    def test_hyperframes_project_cannot_silently_use_remotion_render(self):
        self.plan['renderer']='hyperframes';rw.write_json(self.folder/'plan.json',self.plan)
        with patch.object(rw,'project',return_value=self.folder):
            with self.assertRaisesRegex(ValueError,'Hyperframes'): rw.render('test')

    @patch('reel_workflow.probe', return_value={'duration': 2.0, 'width': 1080, 'height': 1920})
    @patch('reel_commands.inspect_source', return_value={'width': 1080, 'height': 1920, 'fps': '30/1', 'duration': 2, 'has_audio': True})
    def test_init_fresh_replaces_project_safely(self, mock_inspect, mock_probe):
        with tempfile.TemporaryDirectory() as tmp, patch.object(rw, 'STUDIO', Path(tmp).resolve()):
            slug, studio = 'test-fresh-reel', Path(tmp).resolve()
            dest = rw.project(slug)
            review_file = studio / 'outputs/.workflow/reviews' / rw.PROJECT_KIND / f'{slug}.json'
            repo = Path(rw.__file__).resolve().parents[1]
            for shared in ('.agents', 'assets'):  # mounted review template, styles
                (studio / shared).symlink_to(repo / shared)
            takes = studio / 'inputs' / 'takes'
            takes.mkdir(parents=True)
            (takes / '1.mp4').write_bytes(b'fake')

            rw.init(slug, 'takes', 'Test Fresh', fresh=True)
            self.assertTrue((dest / 'plan.json').is_file())
            (dest / 'sentinel.txt').write_text('old work')
            review_file.parent.mkdir(parents=True, exist_ok=True)
            review_file.write_text('{"old":"review"}')
            with self.assertRaisesRegex(ValueError, 'Pass --fresh'):
                rw.init(slug, 'takes', 'Test Fresh', fresh=False)

            # bad new footage: the old project must survive untouched
            (takes / 'take-1.mp4').write_bytes(b'duplicate take number')
            with self.assertRaisesRegex(ValueError, 'same take number'):
                rw.init(slug, 'takes', 'Test Fresh', fresh=True)
            self.assertTrue((dest / 'sentinel.txt').is_file())
            self.assertTrue(review_file.is_file())
            (takes / 'take-1.mp4').unlink()

            # good footage: replaced, and the old project plus its review land in the trash
            rw.init(slug, 'takes', 'Test Fresh', fresh=True)
            self.assertFalse((dest / 'sentinel.txt').exists())
            self.assertFalse(review_file.exists())
            trashed = list((studio / 'outputs/.workflow/trash').glob(f'*/{rw.PROJECT_KIND}/{slug}/sentinel.txt'))
            self.assertEqual(len(trashed), 1)
            self.assertEqual(len(list((studio / 'outputs/.workflow/trash').glob(f'*/{rw.PROJECT_KIND}/{slug}.review.json'))), 1)
            self.assertFalse(any(p.name.endswith('.staging') for p in dest.parent.iterdir()))

class SelectEffectTests(unittest.TestCase):
    def test_select_effect_tailors_options_and_records_the_choice(self):
        import reel_commands
        with tempfile.TemporaryDirectory() as tmp:
            folder=Path(tmp)
            plan={'title':'Ship 3 apps','channel':'Demo Channel','shots':[
                {'id':'01','clip':[1,4.5],'say':'I shipped 3 apps this year','effects':{'status':'pending','effects':[]}},
                {'id':'02','say':'','effects':{'status':'none','effects':[]}}]}
            rw.write_json(folder/'plan.json',plan)
            fake=type('rw',(),{'plan_at':staticmethod(lambda slug:(folder,rw.read_json(folder/'plan.json'))),
                               'make_html':staticmethod(lambda f,p:None),'load_settings':staticmethod(lambda:{})})
            result=reel_commands.select_effect(fake,'demo','01','stat-counter')
            saved=rw.read_json(folder/'plan.json')
            chosen=saved['shots'][0]['effects']
            self.assertEqual(chosen['status'],'selected')
            self.assertEqual(chosen['effects'][0]['name'],'stat-counter')
            self.assertEqual(chosen['effects'][0]['end'],3.5)
            self.assertEqual(chosen['effects'][0]['options']['value'],3)     # taken from what is said
            self.assertNotIn('needs_review',chosen['effects'][0])
            self.assertIn('stat-counter',saved['visual_selection'])
            self.assertEqual(result['effects'],chosen)
            reel_commands.select_effect(fake,'demo','01','brand-mention')   # no company is named
            row=rw.read_json(folder/'plan.json')['shots'][0]['effects']['effects'][0]
            self.assertEqual((row['needs_review'],row['needs']),(True,['brand']))
            with self.assertRaisesRegex(ValueError,'Unknown effect'):
                reel_commands.select_effect(fake,'demo','01','3; rm -rf /')
            with self.assertRaisesRegex(ValueError,'Scene not found'):
                reel_commands.select_effect(fake,'demo','99','none')


if __name__=='__main__': unittest.main()
