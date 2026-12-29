import fs from 'node:fs';
import path from 'node:path';

/**
 * Generates KEYWORD_APPLICABILITY_MATRIX.csv with all 24 sections and all 1,010
 * numbered keywords from Appendix A verbatim, honestly mapped against the actual
 * ÉCLARIVE WebGL2 / Three.js 0.170.0 repository.
 */
const APPENDIX_TEXT = `
1. Photogrammetry & Real-World Scanned Assets
1. Photogrammetry
2. Reality Capture
3. RealityScan
4. 3D Laser Scanning
5. LiDAR Scanning
6. Structured Light Scanning
7. Structured Light Photogrammetry
8. Multi View Stereo
9. Structure From Motion
10. Image Based Reconstruction
11. High Resolution Scanning
12. High Fidelity Scanning
13. Real World Asset Scanning
14. Vehicle Photogrammetry
15. Car Body Scanning
16. Full Vehicle Scanning
17. Automotive Surface Scanning
18. Automotive Component Scanning
19. Engine Bay Scanning
20. Interior Cabin Scanning
21. Dashboard Scanning
22. Steering Wheel Scanning
23. Seat Scanning
24. Wheel Rim Scanning
25. Tire Tread Scanning
26. Brake Caliper Scanning
27. Brake Disc Scanning
28. Exhaust Scanning
29. Headlight Scanning
30. Taillight Scanning
31. Carbon Fiber Scanning
32. Paint Surface Scanning
33. Leather Texture Scanning
34. Rubber Material Scanning
35. Glass Surface Scanning
36. Metal Surface Scanning
37. Chrome Surface Scanning
38. Asphalt Scanning
39. Road Surface Scanning
40. Terrain Scanning
41. Rock Scanning
42. Tree Scanning
43. Foliage Scanning
44. Building Facade Scanning
45. Urban Environment Scanning
46. Street Furniture Scanning
47. Road Sign Scanning
48. Traffic Light Scanning
49. Real World Reference Capture
50. Digital Twin Reconstruction
2. Scanned Asset Processing & 3D Reconstruction
51. Point Cloud Processing
52. Point Cloud Registration
53. Point Cloud Denoising
54. Point Cloud Decimation
55. Point Cloud Meshing
56. Point Cloud Alignment
57. Point Cloud Filtering
58. Point Cloud Segmentation
59. Mesh Reconstruction
60. Mesh Retopology
61. Automatic Retopology
62. Manual Retopology
63. Quad Remeshing
64. Voxel Remeshing
65. Surface Reconstruction
66. Poisson Reconstruction
67. Screened Poisson Reconstruction
68. Alpha Shape Reconstruction
69. Mesh Cleanup
70. Mesh Repair
71. Mesh Decimation
72. Polygon Reduction
73. Triangle Optimization
74. High Poly Mesh
75. Low Poly Mesh
76. Mid Poly Mesh
77. High Resolution Geometry
78. Scan Data Cleanup
79. Scan Alignment
80. Scan Registration
81. Texture Reprojection
82. Texture Baking
83. Normal Baking
84. Ambient Occlusion Baking
85. Curvature Baking
86. Thickness Baking
87. World Space Normal Baking
88. Object Space Normal Baking
89. UV Reconstruction
90. UV Layout Optimization
91. Texture Seam Repair
92. Photogrammetry Texture Cleanup
93. Scan Artifact Removal
94. Hole Filling
95. Surface Smoothing
96. Mesh Welding
97. Geometry Validation
98. Surface Detail Preservation
99. High Fidelity Asset Reconstruction
100. Scan Based Asset Optimization
3. Automotive 3D Modeling & Geometry
101. Automotive CAD Modeling
102. NURBS Modeling
103. Subdivision Surface Modeling
104. Hard Surface Modeling
105. Parametric Modeling
106. Polygonal Modeling
107. Bezier Curve Modeling
108. Surface Modeling
109. Solid Modeling
110. Boolean Modeling
111. Procedural Modeling
112. Automotive Body Modeling
113. Vehicle Shell Modeling
114. Chassis Modeling
115. Fender Modeling
116. Hood Modeling
117. Bumper Modeling
118. Roof Modeling
119. Door Modeling
120. Trunk Modeling
121. Side Skirt Modeling
122. Front Splitter Modeling
123. Rear Diffuser Modeling
124. Rear Wing Modeling
125. Spoiler Modeling
126. Widebody Modeling
127. Fender Flare Modeling
128. Wheel Arch Modeling
129. Wheel Rim Modeling
130. Tire Geometry Modeling
131. Exhaust Tip Modeling
132. Grille Modeling
133. Air Intake Modeling
134. Headlight Housing Modeling
135. Taillight Housing Modeling
136. Interior Trim Modeling
137. Dashboard Geometry
138. Seat Geometry
139. Steering Wheel Geometry
140. Engine Geometry
141. Transmission Geometry
142. Suspension Component Modeling
143. Brake Assembly Modeling
144. Undercarriage Modeling
145. Panel Gap Modeling
146. Body Line Modeling
147. Edge Beveling
148. Weighted Normals
149. Vertex Normal Editing
150. Geometry Instancing
4. PBR Textures & Material Systems
151. Physically Based Rendering
152. PBR Workflow
153. Albedo Map
154. Base Color Map
155. Roughness Map
156. Metallic Map
157. Normal Map
158. Height Map
159. Displacement Map
160. Ambient Occlusion Map
161. Emissive Map
162. Opacity Map
163. Alpha Mask
164. Specular Map
165. Glossiness Map
166. Clearcoat Map
167. Clearcoat Roughness
168. Anisotropy Map
169. Thickness Map
170. Transmission Map
171. Subsurface Color
172. Micro Normal Map
173. Detail Normal Map
174. World Space Normal
175. Tangent Space Normal
176. Object Space Normal
177. Triplanar Projection
178. Parallax Occlusion Mapping
179. Tessellation Displacement
180. Vertex Displacement
181. Texture Atlasing
182. Texture Streaming
183. Virtual Texturing
184. UDIM Texturing
185. Texture Layering
186. Texture Blending
187. Texture Splatting
188. Texture Masking
189. Texture Painting
190. Vertex Color Painting
191. Decal Texturing
192. Procedural Texturing
193. Tileable Textures
194. Seamless Textures
195. Texture Resolution Scaling
196. Anisotropic Filtering
197. Mipmap Generation
198. Texture Compression
199. Texture Baking
200. Material Instancing
5. Advanced Lighting & HDRI
201. HDRI Lighting
202. Image Based Lighting
203. Global Illumination
204. Real Time Global Illumination
205. Baked Global Illumination
206. Screen Space Global Illumination
207. Ray Traced Global Illumination
208. Lumen Global Illumination
209. Dynamic Lighting
210. Static Lighting
211. Mixed Lighting
212. Directional Light
213. Point Light
214. Spot Light
215. Rectangular Area Light
216. Emissive Lighting
217. Indirect Lighting
218. Ambient Lighting
219. Environment Lighting
220. Hemisphere Lighting
221. Light Probes
222. Reflection Probes
223. Radiance Probes
224. Cubemap Lighting
225. Spherical HDRI
226. Panoramic HDRI
227. Environment Map Lighting
228. Sun Position Simulation
229. Realistic Sky Lighting
230. Sky Atmosphere
231. Atmospheric Perspective
232. Rayleigh Scattering
233. Mie Scattering
234. Volumetric Fog
235. Volumetric Clouds
236. Volumetric Light Shafts
237. God Rays
238. Light Bounce
239. Color Bleeding
240. Contact Shadows
241. Soft Shadows
242. Hard Shadows
243. Cascaded Shadow Maps
244. Virtual Shadow Maps
245. Ray Traced Shadows
246. Screen Space Shadows
247. Distance Field Shadows
248. Contact Hardening Shadows
249. Shadow Map Filtering
250. Shadow Bias Control
6. Reflections & Surface Rendering
251. Screen Space Reflections
252. Planar Reflections
253. Cubemap Reflections
254. Reflection Probes
255. Ray Traced Reflections
256. Hardware Ray Tracing
257. Lumen Reflections
258. Hybrid Reflections
259. Real Time Reflections
260. Dynamic Reflections
261. Static Reflections
262. Wet Surface Reflections
263. Water Reflections
264. Car Paint Reflections
265. Chrome Reflections
266. Metallic Reflections
267. Glass Reflections
268. Mirror Reflections
269. Puddle Reflections
270. Road Reflection Mapping
271. Reflection Capture
272. Reflection Capture Blending
273. Box Projected Reflections
274. Parallax Corrected Cubemaps
275. Fresnel Reflections
276. Roughness Based Reflections
277. Glossy Reflections
278. Specular Highlights
279. Anisotropic Reflections
280. Environment Reflection Blending
7. Automotive Materials & Customization Shaders
281. Automotive Paint Shader
282. Metallic Paint
283. Pearlescent Paint
284. Matte Paint
285. Satin Paint
286. Gloss Paint
287. Candy Paint
288. Chameleon Paint
289. Iridescent Paint
290. Clearcoat Shader
291. Double Clearcoat
292. Flake Paint Shader
293. Metallic Flake
294. Carbon Fiber Shader
295. Forged Carbon Shader
296. Brushed Aluminum Shader
297. Polished Aluminum Shader
298. Chrome Shader
299. Titanium Shader
300. Stainless Steel Shader
301. Anodized Metal Shader
302. Rubber Shader
303. Tire Sidewall Shader
304. Leather Shader
305. Alcantara Shader
306. Suede Shader
307. Dashboard Plastic Shader
308. Piano Black Shader
309. Tinted Glass Shader
310. Headlight Glass Shader
311. Taillight Glass Shader
312. Transparent Glass Shader
313. Refractive Glass Shader
314. Emissive Neon Shader
315. LED Shader
316. OLED Display Shader
317. Brake Disc Shader
318. Heated Brake Shader
319. Wet Asphalt Shader
320. Dirty Car Paint Shader
8. Procedural Terrain & Natural Environments
321. Procedural Terrain Generation
322. Heightmap Generation
323. Perlin Noise
324. Simplex Noise
325. OpenSimplex Noise
326. Worley Noise
327. Cellular Noise
328. Voronoi Noise
329. Fractal Noise
330. Fractional Brownian Motion
331. Multifractal Noise
332. Ridged Multifractal
333. Domain Warping
334. Noise Displacement
335. Noise Blending
336. Noise Masking
337. Noise Sampling
338. Noise Octaves
339. Terrain Sculpting
340. Terrain Erosion
341. Hydraulic Erosion
342. Thermal Erosion
343. Wind Erosion
344. Sediment Simulation
345. River Carving
346. Mountain Generation
347. Valley Generation
348. Cliff Generation
349. Rock Formation Generation
350. Procedural Forest Generation
351. Fractal Tree Generation
352. Procedural Tree Modeling
353. Procedural Branch Generation
354. Procedural Leaf Generation
355. Procedural Grass Generation
356. Foliage Instancing
357. Poisson Disk Sampling
358. Biome Generation
359. Biome Blending
360. Terrain Material Blending
361. Slope Based Texturing
362. Height Based Texturing
363. Triplanar Terrain Mapping
364. Terrain Displacement
365. Terrain Tessellation
366. Terrain LOD
367. Virtual Heightfield Mesh
368. Landscape Nanite
369. Ground Cover Instancing
370. Procedural Vegetation Placement
9. Procedural Roads & City Generation
371. Procedural Road Generation
372. Spline Based Roads
373. Road Mesh Extrusion
374. Road Spline Deformation
375. Road Banking
376. Road Camber
377. Road Crown
378. Road Shoulder Generation
379. Road Edge Blending
380. Road Terrain Conforming
381. Road Intersection Generation
382. Highway Generation
383. Highway Junction Generation
384. Roundabout Generation
385. Traffic Circle Generation
386. Road Lane Generation
387. Lane Marking Generation
388. Road Decal Placement
389. Asphalt Material Blending
390. Road Crack Generation
391. Road Pothole Generation
392. Road Wear Mapping
393. Procedural City Generation
394. Procedural Building Generation
395. Building Facade Generation
396. Architectural Modular Kits
397. Modular City Assets
398. Urban Layout Generation
399. Street Network Generation
400. City Block Generation
401. Building Footprint Generation
402. Road Network Graph
403. City Zoning System
404. Procedural Skyscrapers
405. Procedural Windows
406. Procedural Streetlights
407. Street Furniture Placement
408. Procedural Parking Lots
409. Parking Garage Generation
410. Urban Prop Instancing
10. Weather & Wet Surface Effects
411. Dynamic Weather System
412. Realistic Rain Simulation
413. Rain Particle System
414. Rainfall Intensity
415. Rain Splash Effects
416. Rain Droplet Shader
417. Wind Driven Rain
418. Wetness Accumulation
419. Dynamic Wetness
420. Wet Road Shader
421. Wet Asphalt Reflection
422. Puddle Generation
423. Puddle Accumulation
424. Puddle Depth Mapping
425. Puddle Normal Mapping
426. Water Flow Mapping
427. Flow Map Animation
428. Water Surface Shader
429. Water Refraction
430. Water Fresnel
431. Water Caustics
432. Screen Space Refraction
433. Raindrop Windshield Shader
434. Windshield Wiper Animation
435. Water Beading
436. Water Sheeting
437. Tire Water Spray
438. Hydroplaning Effects
439. Mud Splash
440. Mud Accumulation
441. Snowfall Simulation
442. Snow Accumulation
443. Snow Deformation
444. Snow Tracks
445. Ice Surface Shader
446. Frost Shader
447. Fog Weather System
448. Sandstorm Simulation
449. Dust Storm Effects
450. Weather Transition Blending
11. Particles, VFX & Environmental Effects
451. Niagara Particle System
452. GPU Particle Simulation
453. CPU Particle Simulation
454. Particle Emitters
455. Particle Collision
456. Particle Attraction
457. Particle Turbulence
458. Particle Advection
459. Particle Trails
460. Particle Ribbon
461. Particle Instancing
462. Particle LOD
463. Tire Smoke
464. Drift Smoke
465. Burnout Smoke
466. Exhaust Smoke
467. Engine Smoke
468. Dust Particles
469. Gravel Particles
470. Sand Particles
471. Water Spray Particles
472. Mud Splash Particles
473. Rain Splash Particles
474. Spark Particles
475. Metal Impact Sparks
476. Brake Sparks
477. Fire Particles
478. Flame Simulation
479. Exhaust Flame
480. Backfire Effects
481. Heat Haze Distortion
482. Mirage Distortion
483. Shockwave Effects
484. Debris Particles
485. Falling Leaves
486. Flying Grass
487. Snow Particles
488. Windblown Dust
489. Volumetric Smoke
490. Volumetric Fire
491. Soft Particle Blending
492. Depth Fade
493. Particle Collision Response
494. Particle Sub Emitters
495. Particle Motion Vectors
496. Niagara Fluids
497. GPU Fluid Simulation
498. VFX Material Parameter
499. Procedural VFX
500. Real Time VFX Simulation
12. Custom Body Kits & Vehicle Appearance
501. Custom Body Kit System
502. Widebody Kit
503. Rocket Bunny Kit
504. Liberty Walk Kit
505. Pandem Kit
506. Street Body Kit
507. Racing Body Kit
508. Track Body Kit
509. Aero Body Kit
510. Front Bumper Replacement
511. Rear Bumper Replacement
512. Front Splitter
513. Rear Diffuser
514. Side Skirt
515. Fender Flare
516. Wide Fender
517. Overfender
518. Front Lip
519. Rear Lip
520. Canard Kit
521. Dive Plane
522. GT Wing
523. Ducktail Spoiler
524. Active Rear Wing
525. Hood Scoop
526. Hood Vent
527. Roof Scoop
528. Roof Spoiler
529. Custom Grille
530. Custom Headlights
531. Custom Taillights
532. Custom Exhaust Tips
533. Exhaust Diffuser
534. Custom Wheel Arch
535. Custom Hood
536. Carbon Fiber Hood
537. Carbon Fiber Roof
538. Carbon Fiber Trunk
539. Custom Mirror Housing
540. Custom Fender Vent
541. Custom Air Intake
542. Custom Bonnet
543. Body Panel Replacement
544. Modular Body Parts
545. Vehicle Part Attachment
546. Mesh Swap System
547. Modular Vehicle Assembly
548. Body Kit Compatibility
549. Body Kit Collision Mesh
550. Vehicle Appearance Customization
13. Neon, Underglow & Vehicle Lighting
551. Neon Underglow
552. LED Underglow
553. RGB Underglow
554. Dynamic Underglow
555. Animated Neon
556. Neon Light Diffusion
557. Emissive Neon Material
558. Neon Bloom
559. Neon Light Reflection
560. Neon Light Spill
561. Headlight Beam Simulation
562. Adaptive Headlights
563. Matrix LED Headlights
564. Laser Headlights
565. LED Daytime Running Lights
566. Dynamic Turn Signals
567. Sequential Indicators
568. Animated Taillights
569. Brake Light Intensity
570. Reverse Light System
571. Fog Light System
572. Cornering Lights
573. Ambient Interior Lighting
574. Dashboard Illumination
575. RGB Interior Lighting
576. Footwell Lighting
577. Door Panel Lighting
578. Puddle Lamp Projection
579. Welcome Light Animation
580. Light Bar Simulation
581. Light Beam Volumetrics
582. Headlight Volumetric Fog
583. Light Cookie Projection
584. IES Light Profiles
585. Light Attenuation
586. Light Falloff
587. Dynamic Light Occlusion
588. Emissive Texture Animation
589. Brake Light Heat Glow
590. Light Intensity Modulation
14. Suspension & Wheel Customization
591. Adjustable Suspension
592. Air Suspension
593. Hydraulic Suspension
594. Coilover Suspension
595. Active Suspension
596. Adaptive Suspension
597. Ride Height Adjustment
598. Suspension Stiffness Adjustment
599. Spring Rate Adjustment
600. Damper Adjustment
601. Compression Damping
602. Rebound Damping
603. Preload Adjustment
604. Camber Adjustment
605. Caster Adjustment
606. Toe Adjustment
607. Track Width Adjustment
608. Wheel Offset Adjustment
609. Wheel Spacer System
610. Rim Customization
611. Forged Wheels
612. Cast Wheels
613. Flow Formed Wheels
614. Three Piece Wheels
615. Deep Dish Wheels
616. Concave Wheels
617. Split Spoke Wheels
618. Multi Spoke Wheels
619. Wheel Lip
620. Wheel Barrel
621. Wheel Center Cap
622. Wheel Bolt Animation
623. Tire Profile Adjustment
624. Tire Width Adjustment
625. Tire Sidewall Height
626. Tire Compound Selection
627. Tire Pressure Adjustment
628. Wheel Rotation
629. Brake Caliper Color
630. Brake Disc Customization
15. Camera & Cinematic Effects
631. Spring Arm Camera
632. Chase Camera
633. Cockpit Camera
634. First Person Camera
635. Third Person Camera
636. Hood Camera
637. Bumper Camera
638. Wheel Camera
639. Cinematic Camera
640. Drone Camera
641. Free Camera
642. Replay Camera
643. Spectator Camera
644. Dynamic Camera Follow
645. Camera Lag
646. Camera Smoothing
647. Camera Spring Physics
648. Camera Collision Avoidance
649. Speed Based FOV
650. Dynamic Field Of View
651. Camera Shake
652. Procedural Camera Shake
653. Road Vibration
654. Engine Vibration
655. Suspension Camera Response
656. Drift Camera Rotation
657. Cornering Camera Tilt
658. Camera Roll
659. Camera Pitch
660. Camera Yaw
661. Camera Damping
662. Camera Inertia
663. Camera Look Ahead
664. Camera Target Tracking
665. Motion Blur
666. Per Object Motion Blur
667. Depth Of Field
668. Bokeh Simulation
669. Focus Pull
670. Lens Distortion
671. Chromatic Aberration
672. Cinematic Exposure
673. Camera Auto Exposure
674. Film Grain
675. Cinematic Vignette
676. Lens Flare
677. Anamorphic Lens Flare
678. Ghosting Effects
679. Camera Sensor Simulation
680. Rolling Shutter Effects
16. Vehicle Physics & Handling
681. Raycast Vehicle Physics
682. Wheel Collider
683. Suspension Simulation
684. Pacejka Magic Formula
685. Brush Tire Model
686. Tire Slip Angle
687. Slip Ratio
688. Tire Grip Curve
689. Friction Circle
690. Weight Transfer
691. Lateral Weight Transfer
692. Longitudinal Weight Transfer
693. Anti Roll Bar
694. Ackermann Steering
695. Steering Geometry
696. Steering Ratio
697. Steering Feedback
698. Differential Lock
699. Limited Slip Differential
700. Torque Vectoring
701. Engine Torque Curve
702. Engine RPM Simulation
703. Gear Ratio Simulation
704. Automatic Transmission
705. Manual Transmission
706. Dual Clutch Transmission
707. Clutch Simulation
708. Brake Force Distribution
709. ABS Simulation
710. Traction Control
711. Electronic Stability Control
712. Aerodynamic Downforce
713. Aerodynamic Drag
714. Center Of Mass
715. Chassis Deformation
716. Rigid Body Simulation
717. Soft Body Simulation
718. Vehicle Roll Simulation
719. Vehicle Pitch Simulation
720. Vehicle Yaw Simulation
721. Wheel Hop Simulation
722. Tire Temperature Simulation
723. Tire Wear Simulation
724. Brake Temperature Simulation
725. Brake Fade Simulation
726. Suspension Travel
727. Spring Stiffness
728. Shock Damping
729. Ground Contact Physics
730. Vehicle Handling Calibration
17. Environmental Detail & World Building
731. Nanite Geometry
732. Geometry Instancing
733. Hierarchical Instanced Static Mesh
734. GPU Instancing
735. Mesh LOD
736. Nanite LOD
737. Impostor Rendering
738. Billboard Trees
739. Fractal Trees
740. Procedural Foliage
741. Procedural Grass
742. Foliage Wind Animation
743. Vertex Wind Deformation
744. Tree Branch Sway
745. Leaf Animation
746. Grass Interaction
747. Grass Flattening
748. Foliage Collision
749. Procedural Rocks
750. Rock Material Blending
751. Moss Generation
752. Dirt Accumulation
753. Ground Decals
754. Surface Weathering
755. Edge Wear
756. Vertex Paint Weathering
757. Procedural Rust
758. Procedural Grime
759. Procedural Dirt
760. Road Debris
761. Litter Placement
762. Urban Decals
763. Graffiti Decals
764. Building Damage
765. Window Reflection
766. Facade Material Variation
767. Procedural Street Props
768. Procedural Traffic Signs
769. Road Marking Variation
770. Environment Asset Streaming
18. Advanced Animation & Mechanical Details
771. Skeletal Mesh Animation
772. Bone Based Animation
773. Vehicle Rigging
774. Wheel Rigging
775. Suspension Rigging
776. Steering Rigging
777. Engine Rigging
778. Mechanical Rigging
779. Constraint Based Animation
780. Inverse Kinematics
781. Forward Kinematics
782. Wheel Rotation Animation
783. Steering Wheel Animation
784. Pedal Animation
785. Gear Shifter Animation
786. Door Opening Animation
787. Hood Opening Animation
788. Trunk Opening Animation
789. Convertible Roof Animation
790. Active Aero Animation
791. Spoiler Deployment
792. Air Suspension Animation
793. Brake Caliper Animation
794. Engine Component Animation
795. Exhaust Vibration
796. Wiper Animation
797. Mirror Folding Animation
798. Window Animation
799. Seat Adjustment Animation
800. Driver Hand IK
19. Advanced Post Processing
801. Post Processing Volume
802. Bloom
803. HDR Bloom
804. Tone Mapping
805. ACES Color Grading
806. Filmic Color Grading
807. LUT Mapping
808. Local Exposure
809. Auto Exposure
810. Eye Adaptation
811. Screen Space Ambient Occlusion
812. GTAO
813. HBAO
814. Horizon Based Ambient Occlusion
815. Ray Traced Ambient Occlusion
816. Screen Space Reflections
817. Temporal Anti Aliasing
818. FXAA
819. MSAA
820. SMAA
821. TSR
822. DLSS
823. FSR
824. XeSS
825. Temporal Upscaling
826. Spatial Upscaling
827. Frame Generation
828. Motion Vectors
829. Temporal Reprojection
830. Depth Of Field Blur
831. Gaussian Blur
832. Bokeh Blur
833. Radial Blur
834. Directional Blur
835. Velocity Blur
836. Chromatic Aberration
837. Film Grain
838. Vignette
839. Lens Flare
840. Screen Distortion
20. Optimization & Advanced Rendering Architecture
841. Frustum Culling
842. Occlusion Culling
843. Hardware Occlusion Queries
844. Software Occlusion Culling
845. Backface Culling
846. Distance Culling
847. Portal Culling
848. Hierarchical Culling
849. GPU Culling
850. CPU Culling
851. Level Of Detail
852. Hierarchical LOD
853. Nanite Virtualized Geometry
854. Mesh Streaming
855. Texture Streaming
856. Asset Streaming
857. World Partition
858. World Origin Rebasing
859. Virtual Textures
860. Texture Pool Management
861. Draw Call Batching
862. Static Batching
863. Dynamic Batching
864. GPU Instancing
865. Indirect Drawing
866. Multi Draw Indirect
867. Async Compute
868. GPU Profiling
869. CPU Profiling
870. Render Thread Optimization
871. Shader Permutation Optimization
872. Shader Compilation
873. Shader Caching
874. Pipeline State Caching
875. Memory Pooling
876. Object Pooling
877. Physics Substepping
878. Fixed Timestep Simulation
879. Multithreaded Rendering
880. Parallel Asset Loading
21. Advanced City & Open World Rendering
881. Large World Coordinates
882. Open World Streaming
883. Procedural City Mapping
884. City Terrain Mapping
885. Satellite Texture Mapping
886. Aerial Photogrammetry
887. Drone Photogrammetry
888. Building Scan Reconstruction
889. Street View Reconstruction
890. Real World Road Mapping
891. GIS Data Integration
892. Geographic Coordinate Mapping
893. OpenStreetMap Integration
894. Digital Elevation Model
895. Digital Surface Model
896. Digital Terrain Model
897. Road Spline Reconstruction
898. Urban Mesh Reconstruction
899. City Block Instancing
900. Building LOD
901. Window Instancing
902. Procedural Skyscraper Generation
903. Urban Occlusion
904. Street Canyon Lighting
905. Urban Global Illumination
906. Traffic Light Emission
907. Night City Lighting
908. Building Interior Lighting
909. Neon Sign Emission
910. Animated Billboard Lighting
911. Streetlight Shadow Casting
912. Road Surface Decals
913. Parking Line Generation
914. Sidewalk Generation
915. Curb Geometry
916. Roadside Vegetation
917. Urban Prop Scattering
918. City Asset Streaming
919. Traffic Density Mapping
920. World Partition HLOD
22. Realistic Surface & Road Materials
921. Asphalt PBR Material
922. Wet Asphalt
923. Dry Asphalt
924. Rough Asphalt
925. Smooth Asphalt
926. Aged Asphalt
927. Cracked Asphalt
928. Concrete Material
929. Polished Concrete
930. Rough Concrete
931. Gravel Material
932. Loose Gravel
933. Compact Gravel
934. Mud Material
935. Wet Mud
936. Dry Mud
937. Snow Material
938. Packed Snow
939. Fresh Snow
940. Ice Material
941. Black Ice
942. Sand Material
943. Wet Sand
944. Dry Sand
945. Grass Material
946. Wet Grass
947. Forest Ground
948. Rocky Ground
949. Cobblestone Material
950. Brick Road Material
951. Metal Grate Material
952. Road Marking Material
953. Tire Rubber Material
954. Road Tar Material
955. Road Crack Decal
956. Pothole Decal
957. Oil Spill Material
958. Fuel Spill Material
959. Water Stain Material
960. Surface Wear Shader
23. Audio & Driving Immersion
961. FMOD Audio Integration
962. Wwise Audio Integration
963. Engine Audio Synthesis
964. RPM Based Audio
965. Throttle Based Audio
966. Engine Load Audio
967. Exhaust Audio
968. Turbocharger Whistle
969. Supercharger Whine
970. Transmission Whine
971. Gear Shift Audio
972. Clutch Audio
973. Tire Skid Audio
974. Tire Rolling Audio
975. Surface Based Audio
976. Gravel Impact Audio
977. Water Splash Audio
978. Suspension Impact Audio
979. Brake Squeal
980. Doppler Effect
981. Spatial Audio
982. 3D Positional Audio
983. Audio Occlusion
984. Audio Reverb
985. Environmental Ambience
986. Wind Noise Simulation
987. Cabin Sound Attenuation
988. Exhaust Crackle
989. Backfire Audio
990. Adaptive Audio Mixing
24. Final Cinematic & Realism Effects
991. Real Time Reflection Blending
992. Dynamic HDRI Rotation
993. Realistic Sunlight Simulation
994. Golden Hour Lighting
995. Blue Hour Lighting
996. Nighttime Illumination
997. Dynamic Skybox
998. Volumetric Cloud Shadows
999. Atmospheric Fog Blending
1000. Realistic Vehicle Paint Response
1001. Dynamic Car Dirt Accumulation
1002. Procedural Scratch Generation
1003. Dynamic Mud Splattering
1004. Tire Track Deformation
1005. Persistent Skid Marks
1006. Dynamic Puddle Ripples
1007. Windshield Water Flow
1008. Vehicle Reflection Capture
1009. Cinematic Vehicle Showcase
1010. Photorealistic Automotive Visualization
`;

const HEADER_TITLES = new Set([
  '1. Photogrammetry & Real-World Scanned Assets',
  '2. Scanned Asset Processing & 3D Reconstruction',
  '3. Automotive 3D Modeling & Geometry',
  '4. PBR Textures & Material Systems',
  '5. Advanced Lighting & HDRI',
  '6. Reflections & Surface Rendering',
  '7. Automotive Materials & Customization Shaders',
  '8. Procedural Terrain & Natural Environments',
  '9. Procedural Roads & City Generation',
  '10. Weather & Wet Surface Effects',
  '11. Particles, VFX & Environmental Effects',
  '12. Custom Body Kits & Vehicle Appearance',
  '13. Neon, Underglow & Vehicle Lighting',
  '14. Suspension & Wheel Customization',
  '15. Camera & Cinematic Effects',
  '16. Vehicle Physics & Handling',
  '17. Environmental Detail & World Building',
  '18. Advanced Animation & Mechanical Details',
  '19. Advanced Post Processing',
  '20. Optimization & Advanced Rendering Architecture',
  '21. Advanced City & Open World Rendering',
  '22. Realistic Surface & Road Materials',
  '23. Audio & Driving Immersion',
  '24. Final Cinematic & Realism Effects',
]);

// Parse exact 24 sections and 1..1010 entries
const rows = [];
const seenSections = new Set();
let currentSection = '';
for (const rawLine of APPENDIX_TEXT.split('\n')) {
  const line = rawLine.trim();
  if (!line) continue;
  if (HEADER_TITLES.has(line)) {
    currentSection = line;
    seenSections.add(line);
    continue;
  }
  const itemMatch = line.match(/^(\d+)\.\s+(.+)$/);
  if (itemMatch) {
    rows.push({
      num: Number(itemMatch[1]),
      section: currentSection,
      keyword: itemMatch[2],
    });
  }
}
if (seenSections.size !== 24) {
  throw new Error(`Expected 24 sections, saw ${seenSections.size}`);
}

if (rows.length !== 1010) {
  throw new Error(`Expected 1010 keywords, parsed ${rows.length}`);
}
for (let i = 0; i < 1010; i++) {
  if (rows[i].num !== i + 1) {
    throw new Error(`Sequence break at index ${i}: expected ${i + 1}, got ${rows[i].num}`);
  }
}

function classify(num, section, kw) {
  const k = kw.toLowerCase();
  const secNum = Number(section.split('.')[0]);

  // Helper builder
  const mk = (meaning, status, impl, files, assets, evidence, tier, license = 'None / MIT / Web Standard') => ({
    meaning,
    status,
    impl,
    files,
    assets,
    evidence,
    tier,
    license,
  });

  // 1 & 2: Photogrammetry / Scanning / Offline Reconstruction (1..100)
  if (secNum === 1) {
    if (num === 50) return mk('Digital twin workflow', 'NOT_APPLICABLE', 'No real-world scanned twin shipped; 73 vehicles are original procedural models', 'src/engine/vehicles/CarBuilder.ts', 'Licensed CAD/scan data required', 'ASSET_INVENTORY.md', 'offline asset-production pipeline', 'OEM trademark & scan license required');
    return mk('Real-world physical scanning/acquisition technique', 'NOT_APPLICABLE', 'Offline asset-acquisition process; cannot be toggled in browser runtime. Procedural/authored assets used instead.', 'ASSET_INVENTORY.md', 'Physical scanner, RealityCapture/Polycam, legal access', 'ASSET_INVENTORY.md', 'offline asset-production pipeline', 'Requires licensed scan rights & OEM permission');
  }
  if (secNum === 2) {
    if ([74, 75, 76, 97, 98].includes(num)) {
      return mk('Geometry detail validation & budget management', 'MAP_TO_EQUIVALENT', 'VehicleValidator checks dimensions, wheels, materials & bounds on procedural fleet', 'src/engine/vehicles/VehicleValidator.ts', 'Runtime fleet specs', 'npm test (73 vehicles validated)', 'desktop & mobile', 'MIT / internal');
    }
    return mk('Offline scan/mesh post-processing pipeline step', 'NOT_APPLICABLE', 'Executed offline in Blender/DCC prior to GLB export, not at browser runtime', 'src/engine/vehicles/VehicleAssetLoader.ts', 'Blender, MeshLab, DCC tools', 'ASSET_INVENTORY.md', 'offline asset-production pipeline', 'DCC tool licenses apply');
  }

  // 3: Automotive 3D Modeling (101..150)
  if (secNum === 3) {
    if ([101, 102, 103, 104, 109, 110, 140, 141, 144, 148, 149].includes(num)) {
      return mk('Offline CAD/subdivision modeling method or hidden sub-assembly', 'DEFER', 'Procedural ExtrudeGeometry/LatheGeometry used now; CAD/Blender imports supported via GLTFLoader', 'src/engine/vehicles/VehicleAssetLoader.ts', 'Cleared GLB assets', 'ASSET_INVENTORY.md', 'offline asset-production pipeline', 'OEM / asset license required');
    }
    if (num === 150) return mk('GPU instanced repeated geometry', 'IMPLEMENT', 'THREE.InstancedMesh used for persistent skid marks and pooled draw-call batching', 'src/engine/vfx/VehicleVFXManager.ts; src/engine/Scenery.ts', 'None (procedural)', 'tools/verify-aaa.mjs', 'desktop & mobile');
    return mk('3D vehicle geometry component built procedurally', 'IMPLEMENT', 'Procedural extruded chassis, aero parts, wheels, discs, calipers, cockpit & lighting assemblies', 'src/engine/vehicles/CarBuilder.ts; MotorcycleBuilder.ts; WheelBuilder.ts', 'Procedural geometry', 'npm test + 08_garage.png', 'desktop & mobile');
  }

  // 4: PBR Textures & Material Systems (151..200)
  if (secNum === 4) {
    if ([151, 152, 153, 154, 155, 156, 161, 162, 166, 167, 192, 193, 194, 196, 197, 200].includes(num)) {
      return mk('Core physically based material property or sampling', 'IMPLEMENT', 'MeshPhysicalMaterial/StandardMaterial PBR maps, clearcoat, procedural CanvasTextures, mipmaps, max anisotropy=16', 'src/engine/ProceduralTextures.ts; VehicleMaterials.ts', 'Procedural canvas PBR textures', 'tools/verify-aaa.mjs + 02_rivals_sunset.png', 'desktop & mobile');
    }
    if ([186, 187, 190].includes(num)) {
      return mk('Multi-material vertex blending / splatting', 'IMPLEMENT', 'Slope + elevation + fBm/Voronoi vertex-color terrain splatting in Open World & Alpine peaks', 'src/engine/openworld/OpenWorldBuilder.ts; RoadWorldManager.ts', 'Vertex color attributes', '03_alpine_mountains.png; 04_openworld.png', 'desktop & mobile');
    }
    if ([182, 183, 184, 198].includes(num)) {
      return mk('Texture streaming / virtual texturing / KTX2 compression', 'DEFER', 'No external KTX2/Basis decoder shipped; procedural 512–1024px textures keep initial bundle light', 'src/engine/ProceduralTextures.ts', 'Basis/KTX2 transcoder (~500 kB WASM)', 'RENDERER_BENCHMARK.md', 'desktop', 'Apache-2.0 / Khronos if added');
    }
    if ([157, 158, 159, 160, 177, 178, 179].includes(num)) {
      return mk('Advanced surface relief/projection mapping', 'MAP_TO_EQUIVALENT', 'Roughness/emissive maps + procedural wet-asphalt shader normal perturbation used instead of tessellation/POM', 'src/engine/ProceduralTextures.ts', 'Height/normal maps for authored GLBs', '02_rivals_sunset.png', 'high-end mobile & desktop');
    }
    return mk('Secondary PBR texture authoring channel', 'OPTIONAL', 'Supported by Three.js MeshPhysicalMaterial when provided in external GLB assets', 'src/engine/vehicles/VehicleAssetLoader.ts', 'Authored PBR GLB textures', 'ASSET_INVENTORY.md', 'desktop');
  }

  // 5: Advanced Lighting & HDRI (201..250)
  if (secNum === 5) {
    if ([207, 208, 244, 245, 247].includes(num)) {
      return mk('Unreal Lumen / Virtual Shadow Maps / hardware ray tracing', 'MAP_TO_EQUIVALENT', 'Browser WebGL2 lacks Lumen/DXR; mapped to PMREM HDR env map + Hemisphere GI bounce + PCFSoft shadow map', 'src/engine/EnvironmentManager.ts; ProceduralTextures.ts', 'WebGL2 API', 'RENDERER_BENCHMARK.md', 'desktop', 'Proprietary / Unreal-only / no browser DXR');
    }
    if ([201, 202, 212, 216, 218, 219, 220, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 236, 237, 240, 241, 249, 250].includes(num)) {
      return mk('Environment lighting, atmosphere, sky scattering & shadows', 'IMPLEMENT', 'PMREM equirectangular golden-hour IBL, Rayleigh+Mie sky shader, fBm clouds, additive god-ray shafts, PCF shadows + bias', 'src/engine/EnvironmentManager.ts; ProceduralTextures.ts', 'Procedural HDR canvas env map', '02_rivals_sunset.png; 03_alpine_mountains.png', 'desktop & high-end mobile');
    }
    if ([203, 204, 206, 217, 238, 239].includes(num)) {
      return mk('Indirect global illumination bounce approximation', 'MAP_TO_EQUIVALENT', 'HemisphereLight dynamically syncs sky horizon & fog ground-bounce tint to simulate indirect fill', 'src/engine/EnvironmentManager.ts', 'None', '02_rivals_sunset.png', 'desktop & mobile');
    }
    if ([243, 246, 248].includes(num)) {
      return mk('Cascaded / distance-managed shadow maps', 'MAP_TO_EQUIVALENT', 'Single player-following DirectionalLight ortho shadow frustum tuned to 44m range with -0.0006 bias', 'src/engine/EnvironmentManager.ts', 'None', 'tools/verify-aaa.mjs', 'desktop & high-end mobile');
    }
    if (num === 235) return mk('Volumetric clouds', 'MAP_TO_EQUIVALENT', 'Layered drifting 4-octave fBm rim-lit cloud strata inside sky fragment shader', 'src/engine/EnvironmentManager.ts', 'None', '02_rivals_sunset.png', 'desktop & high-end mobile');
    if (num === 234) return mk('Volumetric fog', 'MAP_TO_EQUIVALENT', 'FogExp2 density blended by weather + horizon scattering & god-ray shafts', 'src/engine/EnvironmentManager.ts', 'None', '05_night_rain.png', 'desktop & mobile');
    return mk('Additional lighting source/probe variant', 'OPTIONAL', 'Supported in Three.js scenes; budgeted conservatively for mobile fill-rate', 'src/engine/EnvironmentManager.ts', 'None', 'RENDERER_BENCHMARK.md', 'desktop');
  }

  // 6: Reflections & Surface Rendering (251..280)
  if (secNum === 6) {
    if ([255, 256, 257].includes(num)) {
      return mk('Hardware ray-traced / Lumen reflections', 'NOT_APPLICABLE', 'Browser WebGL2 does not expose hardware ray tracing or Unreal Lumen', 'RENDERER_BENCHMARK.md', 'No WebGL2 DXR API', 'RENDERER_BENCHMARK.md', 'desktop', 'Unsupported in WebGL2');
    }
    if ([251, 252, 258, 259, 260, 273, 274].includes(num)) {
      return mk('Screen-space or planar real-time reflection', 'MAP_TO_EQUIVALENT', 'Using PMREM IBL + dynamic wet-road puddle roughness modulation + water Fresnel sky reflection (zero fake RT claim)', 'src/engine/ProceduralTextures.ts; OpenWorldBuilder.ts', 'None', '04_openworld.png; 05_night_rain.png', 'high-end mobile & desktop');
    }
    if ([253, 254, 262, 263, 264, 265, 266, 267, 269, 270, 275, 276, 277, 278, 280].includes(num)) {
      return mk('Cubemap/PMREM/Fresnel material reflection response', 'IMPLEMENT', 'Equirectangular PMREM reflection map driving clearcoat, chrome, glass, wet asphalt & ocean Fresnel shader', 'src/engine/ProceduralTextures.ts; VehicleMaterials.ts; OpenWorldBuilder.ts', 'Procedural PMREM env map', '04_openworld.png; 08_garage.png', 'desktop & mobile');
    }
    return mk('Specialized reflection capture / anisotropy variant', 'OPTIONAL', 'Three.js r170 supports anisotropy/cube capture where needed on hero scenes', 'src/engine/vehicles/VehicleMaterials.ts', 'None', 'ASSET_INVENTORY.md', 'desktop');
  }

  // 7: Automotive Materials & Shaders (281..320)
  if (secNum === 7) {
    if ([281, 282, 284, 285, 286, 290, 294, 298, 299, 302, 307, 309, 310, 311, 312, 315, 316, 317, 318, 319].includes(num)) {
      return mk('Automotive PBR surface shader/finish', 'IMPLEMENT', 'MeshPhysicalMaterial clearcoat paint, carbon weave map, chrome, matte trim, glass, emissive LED/OLED, heated brake rotors, wet asphalt shader', 'src/engine/vehicles/VehicleMaterials.ts; CarBuilder.ts; ProceduralTextures.ts', 'Procedural carbon/dash/road maps', '08_garage.png; tools/test-aaa.mjs', 'desktop & mobile');
    }
    if ([283, 287, 288, 289, 292, 293, 295].includes(num)) {
      return mk('Specialty pearlescent/flake/iridescent finish', 'DEFER', 'Single metallic clearcoat shader supports 12 colors; iridescence/flake normal noise deferred', 'src/engine/vehicles/VehicleMaterials.ts', 'Micro-flake normal map', 'ASSET_INVENTORY.md', 'desktop');
    }
    return mk('Secondary interior/weathering shader material', 'OPTIONAL', 'Can be authored into external GLBs or added in a future material pack', 'src/engine/vehicles/VehicleMaterials.ts', 'Tiled PBR maps', 'ASSET_INVENTORY.md', 'desktop');
  }

  // 8: Procedural Terrain & Natural Environments (321..370)
  if (secNum === 8) {
    if ([367, 368].includes(num)) return mk('Unreal Virtual Heightfield Mesh / Landscape Nanite', 'NOT_APPLICABLE', 'Unreal-only terrain virtualization; replaced by 240m streamed 24×24 heightfield sectors', 'src/engine/openworld/OpenWorldBuilder.ts', 'None', 'WORLD_AND_ROAD_DATA_REPORT.md', 'desktop', 'Unreal-only');
    if ([321, 322, 323, 326, 327, 328, 329, 330, 332, 333, 335, 337, 338, 346, 356, 357, 358, 359, 360, 361, 362, 370].includes(num)) {
      return mk('Deterministic procedural terrain, noise & organic scatter', 'IMPLEMENT', 'Perlin/fBm/ridged/Voronoi/domain-warp noise, slope+elevation biome splats, Poisson disk sampling, sculpted alpine peaks', 'src/engine/terrain/ProceduralNoise.ts; OpenWorldBuilder.ts; RoadWorldManager.ts', 'None (seeded math)', 'tools/test-aaa.mjs + 03_alpine_mountains.png + 04_openworld.png', 'desktop & high-end mobile');
    }
    if ([324, 325, 331, 340, 341, 342, 343, 344, 345].includes(num)) {
      return mk('Simplex/erosion/hydrology offline sculpting', 'MAP_TO_EQUIVALENT', 'Perlin gradient noise + domain-warped fBm + ridged valleys approximate erosion shapes fast in JS', 'src/engine/terrain/ProceduralNoise.ts', 'None', 'tools/test-aaa.mjs', 'desktop');
    }
    if ([350, 351, 352, 353, 354, 355, 369].includes(num)) {
      return mk('Procedural vegetation/grass generation', 'MAP_TO_EQUIVALENT', 'Low-poly pine/broadleaf/palm meshes merged via Scenery batching with GPU wind sway shader', 'src/engine/openworld/OpenWorldBuilder.ts; Scenery.ts', 'None', '04_openworld.png', 'desktop & mobile');
    }
    return mk('Secondary terrain/cliff authoring feature', 'DEFER', 'Future enhancement (triplanar cliff shader, terrain LOD tiles, dense ground cover)', 'src/engine/openworld/OpenWorldBuilder.ts', 'Detail cliff textures', 'WORLD_AND_ROAD_DATA_REPORT.md', 'desktop');
  }

  // 9: Procedural Roads & City Generation (371..410)
  if (secNum === 9) {
    if ([371, 372, 373, 374, 378, 380, 381, 382, 384, 386, 387, 393, 394, 395, 396, 397, 402, 404, 405, 406, 410].includes(num)) {
      return mk('Spline roads, intersections, roundabouts & city blocks', 'IMPLEMENT', 'Continuous spline ribbons, bridges, tunnels, roundabouts, A* road graph, 4 multi-part city archetypes, streetlights & instanced props', 'src/engine/RoadWorldManager.ts; OpenWorldBuilder.ts; RoadGraphRuntime.ts', 'Procedural road/building textures', 'npm test + 02_rivals_sunset.png + 04_openworld.png', 'desktop & mobile');
    }
    if ([375, 376, 377].includes(num)) {
      return mk('Road banking, camber & crown cross-slope', 'DEFER', 'Centerline elevation/curvature implemented; cross-slope camber deferred to preserve lane physics symmetry', 'src/engine/Alignment.ts', 'None', 'WORLD_AND_ROAD_DATA_REPORT.md', 'desktop');
    }
    return mk('Urban props, wear decals & parking detail', 'OPTIONAL', 'Future street-detail dressing pass', 'src/engine/openworld/OpenWorldBuilder.ts', 'Decal textures', 'WORLD_AND_ROAD_DATA_REPORT.md', 'desktop');
  }

  // 10: Weather & Wet Surface Effects (411..450)
  if (secNum === 10) {
    if ([411, 412, 413, 414, 418, 419, 420, 421, 422, 423, 428, 430, 437, 447, 450].includes(num)) {
      return mk('Coordinated weather, rain particles, wet asphalt & Fresnel water', 'IMPLEMENT', 'Weather transitions drive fog density, wet-asphalt puddle shader roughness, grip multiplier, rain particles, tire water spray & animated water shader', 'src/engine/EnvironmentManager.ts; ProceduralTextures.ts; VehicleVFXManager.ts; OpenWorldBuilder.ts', 'None', '05_night_rain.png; npm test (wet stop > dry)', 'desktop & mobile');
    }
    if ([433, 434, 435, 436, 441, 442, 443, 444, 445, 446, 448, 449].includes(num)) {
      return mk('Windshield drops, wipers, snow deformation & sandstorms', 'DEFER', 'Not simulated in physics/mesh yet; omitted rather than faked with overlays', 'src/engine/EnvironmentManager.ts', 'Animated wiper rig & cockpit glass UV', 'REALISM_AUDIT.md', 'desktop');
    }
    return mk('Advanced puddle refraction/caustics/flow effects', 'OPTIONAL', 'Approximated by dual-wave normal shimmer & specular sky Fresnel', 'src/engine/openworld/OpenWorldBuilder.ts', 'Normal/flow maps', '04_openworld.png', 'high-end mobile & desktop');
  }

  // 11: Particles, VFX & Environmental Effects (451..500)
  if (secNum === 11) {
    if ([451, 496].includes(num)) return mk('Unreal Niagara particle/fluid system', 'NOT_APPLICABLE', 'Unreal Engine proprietary middleware; mapped to pooled Three.js Points/Sprites/InstancedMesh VFX', 'src/engine/vfx/VehicleVFXManager.ts', 'None', '05_night_rain.png', 'desktop', 'Unreal-only');
    if ([452, 453, 454, 459, 460, 461, 463, 464, 468, 471, 479, 499, 500].includes(num)) {
      return mk('Pooled particles, tire smoke, water spray, trails & exhaust flames', 'IMPLEMENT', 'VehicleVFXManager pools 120 instanced skid quads, twin taillight ribbons, 64 spray/smoke particles; CarBuilder nitro flames & TrafficManager bursts', 'src/engine/vfx/VehicleVFXManager.ts; TrafficManager.ts; CarBuilder.ts', 'Glow/smoke procedural sprites', '02_rivals_sunset.png; 05_night_rain.png', 'desktop & mobile');
    }
    if ([481, 482, 489, 490, 497].includes(num)) {
      return mk('Screen-space heat haze / volumetric fluid simulation', 'DEFER', 'Too costly for mainstream mobile WebGL2; future Ultra desktop option', 'src/engine/RenderPipeline.ts', 'None', 'PERFORMANCE_MATRIX.md', 'desktop');
    }
    return mk('Additional particle emitter effects (sparks/leaves/snow/sub-emitters)', 'OPTIONAL', 'Pool architecture supports extra color/velocity profiles as needed', 'src/engine/vfx/VehicleVFXManager.ts', 'None', 'REALISM_AUDIT.md', 'desktop');
  }

  // 12: Custom Body Kits & Appearance (501..550)
  if (secNum === 12) {
    if ([503, 504, 505].includes(num)) return mk('Third-party trademarked aftermarket body kit brand', 'NOT_APPLICABLE', 'Trademarked brands (Rocket Bunny, Liberty Walk, Pandem) excluded; original ÉCLARIVE styling only', 'ASSET_INVENTORY.md', 'Written brand license required', 'ASSET_INVENTORY.md', 'offline asset-production pipeline', 'Trademarked IP');
    if ([512, 513, 514, 522, 523, 532, 536, 550].includes(num)) {
      return mk('Body styling components & livery decals', 'IMPLEMENT', 'Built into procedural silhouettes + selectable paints (12), decals (5 incl. carbon hood), and rims (5)', 'src/engine/vehicles/CarBuilder.ts; src/components/GarageScreen.tsx', 'Procedural geometry & decals', '08_garage.png', 'desktop & mobile');
    }
    return mk('Modular swappable aftermarket kit part', 'DEFER', 'Requires modular authored GLB attachments & validated hitbox updates before exposing UI', 'src/engine/vehicles/VehicleAssetLoader.ts', 'Modular GLB kit meshes', 'REALISM_AUDIT.md', 'desktop');
  }

  // 13: Neon, Underglow & Vehicle Lighting (551..590)
  if (secNum === 13) {
    if ([561, 565, 569, 574, 581, 589, 590].includes(num)) {
      return mk('Vehicle headlight beams, DRL, brake glow & dash illumination', 'IMPLEMENT', 'Night-modulated headlights, beam cones, brake light intensity, backlit dashboard screen & heated brake rotor glow', 'src/engine/vehicles/CarBuilder.ts; VehicleMaterials.ts', 'Procedural dash canvas map', '05_night_rain.png; tools/test-aaa.mjs', 'desktop & mobile');
    }
    if ([551, 552, 553, 554, 555, 556, 557, 558, 559, 560].includes(num)) {
      return mk('Optional neon underglow customization', 'OPTIONAL', 'Not currently exposed in Garage UI; restrained OEM lighting prioritized over neon spill', 'src/components/GarageScreen.tsx', 'None', 'REALISM_AUDIT.md', 'desktop');
    }
    return mk('Matrix/laser/IES/turn-signal lighting features', 'DEFER', 'Requires dedicated rigging/shader masks per car model', 'src/engine/vehicles/CarBuilder.ts', 'IES cookies / lamp masks', 'REALISM_AUDIT.md', 'desktop');
  }

  // 14: Suspension & Wheel Customization (591..630)
  if (secNum === 14) {
    if ([610, 617, 618, 620, 621, 628].includes(num)) {
      return mk('Rim customization, spokes, barrel, hub & wheel rotation', 'IMPLEMENT', '5 selectable rim designs (y_spoke, turbine, track_5, classic_mesh, adventure_spoke), spinning hubs & stationary calipers', 'src/engine/vehicles/WheelBuilder.ts; GarageScreen.tsx', 'Procedural Lathe/Box geometry', '08_garage.png; npm test', 'desktop & mobile');
    }
    if ([597, 598, 599, 600, 601, 602, 603, 604, 605, 606, 607, 608, 609, 623, 624, 625, 626, 627, 629, 630].includes(num)) {
      return mk('Garage tuning sliders for suspension/alignment/tires/calipers', 'DEFER', 'Core upgrade tracks (Engine/Tires/Brakes/Handling/Nitro) live; fine coilover/camber tuning sliders deferred', 'src/components/GarageScreen.tsx; src/engine/physics/PacejkaTire.ts', 'None', 'VEHICLE_PHYSICS_REPORT.md', 'desktop');
    }
    return mk('Specialty wheel manufacturing/air-hydro suspension type', 'MAP_TO_EQUIVALENT', 'Modeled as spring/damper/ARB constants inside PacejkaTire/Dynamics; no distinct hydraulic rig', 'src/engine/physics/PacejkaTire.ts', 'None', 'VEHICLE_PHYSICS_REPORT.md', 'desktop');
  }

  // 15: Camera & Cinematic Effects (631..680)
  if (secNum === 15) {
    if ([631, 632, 633, 634, 635, 636, 639, 642, 644, 645, 646, 647, 649, 650, 651, 652, 656, 657, 658, 659, 660, 661, 662, 663, 664, 665, 671, 672, 675].includes(num)) {
      return mk('Multi-camera system, dynamic FOV, replay & restrained post-FX', 'IMPLEMENT', '5 cameras (Cockpit/Chase/Close Rear/Hood/Cinematic), ReplayBuffer (KeyR 0.35×), spring damping, speed FOV, shake toggle, CinemaSpeedShader vignette/chroma/edge blur', 'src/engine/VehiclePhysics.ts; OpenWorldPhysics.ts; ReplayBuffer.ts; RenderPipeline.ts', 'None', 'tools/verify-aaa.mjs (KeyC & KeyR)', 'desktop & mobile');
    }
    if ([666, 667, 668, 669, 670, 673, 674, 676, 677, 678, 679, 680].includes(num)) {
      return mk('Heavy optical/lens post-FX (DOF, bokeh, anamorphic flare, rolling shutter)', 'DEFER', 'Omitted during gameplay to keep road clarity high and mobile GPU cost low', 'src/engine/RenderPipeline.ts', 'None', 'RENDERER_BENCHMARK.md', 'desktop');
    }
    return mk('Additional bumper/wheel/drone/spectator camera angle', 'OPTIONAL', 'Easy additive camera slots when requested', 'src/engine/VehiclePhysics.ts', 'None', 'REALISM_AUDIT.md', 'desktop');
  }

  // 16: Vehicle Physics & Handling (681..730)
  if (secNum === 16) {
    if ([681, 683, 684, 686, 687, 688, 689, 690, 691, 692, 693, 694, 695, 696, 699, 701, 702, 703, 704, 712, 713, 714, 715, 718, 719, 720, 724, 726, 727, 728, 729, 730].includes(num)) {
      return mk('Core vehicle dynamics, Pacejka-inspired tire model, Ackermann & thermal glow', 'IMPLEMENT', 'Fixed 120 Hz Dynamics + PacejkaTire (B/C/D/E curve, slip angle/ratio, load transfer, ARB, Ackermann front pivots, aero downforce/drag, brake temp glow, visual chassis dent)', 'src/engine/Dynamics.ts; src/engine/physics/PacejkaTire.ts; CarBuilder.ts', 'Gameplay-calibrated estimates (not OEM)', 'npm test + tools/test-aaa.mjs + tools/test-rivals.mjs', 'desktop & mobile');
    }
    if ([685, 716, 717].includes(num)) {
      return mk('Brush tire / full rigid-body / soft-body solver (Ammo/Rapier/BeamNG)', 'MAP_TO_EQUIVALENT', 'Custom deterministic 120 Hz analytical vehicle solver replaces heavy WASM soft-body engine for instant web boot', 'src/engine/Dynamics.ts', 'Rapier/Ammo WASM if full rigid-body added', 'VEHICLE_PHYSICS_REPORT.md', 'desktop');
    }
    if ([705, 706, 707, 709, 710, 711, 721, 722, 723, 725].includes(num)) {
      return mk('Manual clutch / ABS / ESC / tire wear / brake fade simulation', 'DEFER', 'Auto transmission & stability envelope active; tire wear & brake fade deferred to avoid frustrating arcade-sim runs', 'src/engine/Dynamics.ts', 'None', 'VEHICLE_PHYSICS_REPORT.md', 'desktop');
    }
    return mk('Additional differential/torque-vectoring/collider tuning', 'MAP_TO_EQUIVALENT', 'AWD/RWD/4WD torque split bias estimated inside computeSuspensionState', 'src/engine/physics/PacejkaTire.ts', 'None', 'VEHICLE_PHYSICS_REPORT.md', 'desktop');
  }

  // 17: Environmental Detail & World Building (731..770)
  if (secNum === 17) {
    if ([731, 736].includes(num)) return mk('Unreal Nanite virtualized geometry', 'NOT_APPLICABLE', 'Unreal Engine proprietary meshlet pipeline; unavailable in WebGL2 Three.js r170', 'RENDERER_BENCHMARK.md', 'Unreal-only', 'RENDERER_BENCHMARK.md', 'desktop', 'Unreal-only');
    if ([732, 733, 734, 740, 742, 743, 749, 750, 753, 765, 766, 767, 770].includes(num)) {
      return mk('Instanced props, wind-animated foliage, rock splats & sector streaming', 'IMPLEMENT', 'GPU wind vertex-sway shader on trees, Scenery batching, InstancedMesh skids, 5×5 sector streaming, sculpted rocks & window reflections', 'src/engine/openworld/OpenWorldBuilder.ts; Scenery.ts; VehicleVFXManager.ts', 'None', '04_openworld.png; tools/verify-aaa.mjs', 'desktop & mobile');
    }
    if ([735, 737, 738].includes(num)) return mk('Mesh/impostor LOD swapping', 'MAP_TO_EQUIVALENT', 'Distance-based active sector window (5×5×240m) + horizon silhouette ring cull distant geometry cheaply', 'src/engine/openworld/OpenWorldBuilder.ts; EnvironmentManager.ts', 'None', '04_openworld.png', 'desktop & mobile');
    return mk('Micro weathering/graffiti/debris/grass flattening details', 'DEFER', 'Deferred until authored texture atlases and higher desktop budget are targeted', 'src/engine/openworld/OpenWorldBuilder.ts', 'Decal atlas', 'WORLD_AND_ROAD_DATA_REPORT.md', 'desktop');
  }

  // 18: Advanced Animation & Mechanical Details (771..800)
  if (secNum === 18) {
    if ([774, 776, 782, 783, 792, 793].includes(num)) {
      return mk('Wheel spin, Ackermann steering pivot, steering wheel & caliper mount', 'IMPLEMENT', 'Wheels spin by v/R, front pivots use Ackermann angles, steering wheel rotates in cockpit, calipers stay non-rotating on pivot', 'src/engine/vehicles/CarBuilder.ts; WheelBuilder.ts; MotorcycleBuilder.ts', 'Procedural rig hierarchy', 'npm test + 08_garage.png', 'desktop & mobile');
    }
    if ([771, 772, 780, 781, 800].includes(num)) {
      return mk('Skeletal bone animation / driver hand IK', 'DEFER', 'Requires rigged character/driver GLB assets with hand/foot bone targets', 'src/engine/vehicles/VehicleAssetLoader.ts', 'Rigged GLB driver mesh', 'ASSET_INVENTORY.md', 'desktop');
    }
    return mk('Articulated doors, hood, roof, wipers & active aero', 'DEFER', 'Requires multi-part rigged vehicle GLBs with verified hinge pivots', 'src/engine/vehicles/VehicleAssetLoader.ts', 'Rigged GLB vehicles', 'ASSET_INVENTORY.md', 'desktop');
  }

  // 19: Advanced Post Processing (801..840)
  if (secNum === 19) {
    if ([821, 822, 823, 824, 825, 827, 828, 829].includes(num)) {
      return mk('Proprietary/temporal upscaling & frame generation (DLSS/FSR/XeSS/TSR)', 'BLOCKED', 'No WebGL2 browser API/SDK for DLSS/FSR/XeSS/FrameGen; replaced by adaptive DPR scaling (0.68–1.0×)', 'src/engine/GameEngine.ts; RenderPipeline.ts', 'Native GPU/SDK extensions unavailable in WebGL2', 'RENDERER_BENCHMARK.md', 'desktop', 'NVIDIA/AMD/Intel SDK & browser limits');
    }
    if ([802, 803, 804, 805, 806, 833, 834, 835, 836, 838].includes(num)) {
      return mk('HDR bloom, ACES filmic tone mapping & velocity post-pass', 'IMPLEMENT', 'EffectComposer (HalfFloat HDR) -> UnrealBloomPass (0.28–0.42) -> CinemaSpeedShader (edge radial blur, restrained chroma, vignette) -> OutputPass (ACES)', 'src/engine/RenderPipeline.ts', 'EXT_color_buffer_float', '02_rivals_sunset.png; tools/verify-aaa.mjs', 'desktop & high-end mobile');
    }
    if ([811, 812, 813, 814, 815, 816, 817, 818, 820].includes(num)) {
      return mk('SSAO / GTAO / SSR / TAA / SMAA post passes', 'MAP_TO_EQUIVALENT', 'Contact shadow planes + WebGL2 MSAA (antialias=true on Med+) used to stay fast on phones & SwiftShader', 'src/engine/RenderPipeline.ts; CarBuilder.ts', 'None', 'RENDERER_BENCHMARK.md', 'desktop');
    }
    return mk('Optional filmic grading LUT / DOF / lens flare', 'DEFER', 'Held back to preserve driving visibility & frame-time budget', 'src/engine/RenderPipeline.ts', 'LUT texture if added', 'PERFORMANCE_MATRIX.md', 'desktop');
  }

  // 20: Optimization & Rendering Architecture (841..880)
  if (secNum === 20) {
    if ([853, 857].includes(num)) return mk('Unreal Nanite / World Partition', 'MAP_TO_EQUIVALENT', 'Replaced by 5×5×240m streamed open-world sectors + 18 pooled curved highway chunks', 'src/engine/openworld/OpenWorldBuilder.ts; RoadWorldManager.ts', 'None', '04_openworld.png', 'desktop & mobile', 'Unreal-only');
    if ([841, 845, 846, 850, 861, 862, 864, 868, 869, 872, 875, 876, 877, 878].includes(num)) {
      return mk('Core rendering, culling, pooling & fixed-step optimization', 'IMPLEMENT', 'Frustum culling (disabled only on deformed ribbons), backface culling, sector distance culling, Scenery static batching, InstancedMesh, object pooling, 120 Hz fixed substepping, Chrome/Node profiling', 'src/engine/GameEngine.ts; TrafficManager.ts; RoadWorldManager.ts; Scenery.ts; SpatialHashGrid.ts', 'None', 'tools/verify-aaa.mjs; RENDERER_BENCHMARK.md', 'desktop & mobile');
    }
    if ([843, 849, 865, 866, 867, 879].includes(num)) {
      return mk('GPU multi-draw indirect / async compute / multithreaded render', 'NOT_APPLICABLE', 'Standard WebGL2 lacks compute shaders, MDI, and multi-thread command lists (WebGPU future path)', 'RENDERER_BENCHMARK.md', 'WebGPU browser ubiquity', 'RENDERER_BENCHMARK.md', 'desktop', 'WebGL2 API limit');
    }
    return mk('Additional streaming/caching/LOD optimization', 'DEFER', 'Future optimization as external GLB asset library grows', 'src/engine/vehicles/VehicleAssetLoader.ts', 'None', 'PERFORMANCE_MATRIX.md', 'desktop');
  }

  // 21: Advanced City & Open World Rendering (881..920)
  if (secNum === 21) {
    if ([885, 886, 887, 888, 889, 890, 891, 892, 893, 894, 895, 896].includes(num)) {
      return mk('Real-world GIS / OSM / DEM / satellite / Street View data', 'BLOCKED', 'Fictional ÉCLARIVE regions intentionally used; external tile/OSM/satellite scraping without license/attribution is prohibited', 'WORLD_AND_ROAD_DATA_REPORT.md', 'Licensed GIS/OSM/DEM data + attribution', 'WORLD_AND_ROAD_DATA_REPORT.md', 'offline asset-production pipeline', 'OSM ODbL / commercial imagery license required');
    }
    if ([882, 883, 897, 899, 902, 906, 907, 916, 919].includes(num)) {
      return mk('Streamed fictional open-world city & road rendering', 'IMPLEMENT', '5×5 sector streaming, 4 multi-part skyscraper/hotel/office/residential archetypes, emissive night windows, streetlights, roadside trees & traffic density', 'src/engine/openworld/OpenWorldBuilder.ts; OpenWorldTraffic.ts; RoadWorldManager.ts', 'Procedural building maps', '04_openworld.png; 05_night_rain.png', 'desktop & mobile');
    }
    if (num === 920) return mk('World Partition HLOD', 'MAP_TO_EQUIVALENT', 'Mapped to 360° horizon silhouette ring around camera for distant skyline/mountains', 'src/engine/EnvironmentManager.ts', 'None', '02_rivals_sunset.png', 'desktop & mobile', 'Unreal-only');
    return mk('Detailed sidewalks/curbs/billboards/interior parallax', 'DEFER', 'Future urban dressing milestone', 'src/engine/openworld/OpenWorldBuilder.ts', 'Facade atlases', 'WORLD_AND_ROAD_DATA_REPORT.md', 'desktop');
  }

  // 22: Realistic Surface & Road Materials (921..960)
  if (secNum === 22) {
    if ([921, 922, 923, 924, 925, 928, 931, 934, 937, 942, 945, 947, 948, 952, 953].includes(num)) {
      return mk('Core road & biome PBR/vertex surface material', 'IMPLEMENT', 'Wet/dry procedural asphalt PBR shader, lane markings, rubber tires, concrete barriers, biome-blended gravel/sand/grass/snow/rock/mud vertex splats', 'src/engine/ProceduralTextures.ts; OpenWorldBuilder.ts; RoadWorldManager.ts', 'Procedural textures + vertex colors', '03_alpine_mountains.png; 04_openworld.png; 05_night_rain.png', 'desktop & mobile');
    }
    return mk('Specialized road wear/cracks/pothole/oil/cobblestone decal', 'DEFER', 'Requires curated tiled PBR scan decals (e.g. CC0 ambientCG / Poly Haven) before adding', 'ASSET_INVENTORY.md', 'CC0 PBR surface scans', 'ASSET_INVENTORY.md', 'desktop');
  }

  // 23: Audio & Driving Immersion (961..990)
  if (secNum === 23) {
    if ([961, 962].includes(num)) return mk('Commercial FMOD / Wwise audio middleware', 'BLOCKED', 'Requires commercial SDK license, account & WASM bundle; replaced with native zero-cost Web Audio synthesizer', 'src/audio/AudioManager.ts', 'Licensed FMOD/Wwise SDK', 'REALISM_AUDIT.md', 'desktop & mobile', 'Proprietary SDK license');
    if ([963, 964, 965, 966, 967, 971, 973, 974, 975, 980, 985, 986, 990].includes(num)) {
      return mk('Procedural Web Audio driving sound engine', 'IMPLEMENT', 'Multi-oscillator RPM/throttle/profile synth (v10/v8/hyper/ev/inline4/twin/triple), gear shift pop, surface-aware tire roll filter (asphalt/wet/gravel/grass), Doppler near-miss pass-by, wind noise & adaptive mix', 'src/audio/AudioManager.ts', 'Zero external copyrighted audio', 'npm run build + code audit', 'desktop & mobile');
    }
    return mk('Turbo/supercharger/spatial 3D/reverb/occlusion/backfire audio', 'DEFER', 'Web Audio PannerNode/ConvolverNode candidates for next audio pass', 'src/audio/AudioManager.ts', 'Synthetic IR buffer', 'REALISM_AUDIT.md', 'desktop');
  }

  // 24: Final Cinematic & Realism Effects (991..1010)
  if (secNum === 24) {
    if ([991, 993, 994, 995, 996, 997, 999, 1000, 1005, 1009].includes(num)) {
      return mk('Integrated lighting, mood, skid marks & showcase presentation', 'IMPLEMENT', 'Golden/blue hour & night sky transitions, dynamic fog blending, clearcoat paint response, persistent instanced skid marks, 3D garage showcase', 'src/engine/EnvironmentManager.ts; VehicleVFXManager.ts; GaragePreview3D.tsx', 'None', '02_rivals_sunset.png; 05_night_rain.png; 08_garage.png', 'desktop & mobile');
    }
    if (num === 1010) return mk('Photorealistic automotive visualization goal', 'MAP_TO_EQUIVALENT', 'Elevated WebGL2 stylized-realistic presentation; true photorealism requires licensed CAD/scanned GLBs + path-traced/WebGPU lighting', 'REALISM_AUDIT.md', 'Licensed hero GLB assets', '01_landing.png; 02_rivals_sunset.png', 'desktop');
    return mk('Dynamic dirt/scratches/mud splatter/cloud shadows/puddle ripples', 'DEFER', 'Future shader/decal layer once core hero assets are upgraded', 'src/engine/vfx/VehicleVFXManager.ts', 'Noise/wear masks', 'REALISM_AUDIT.md', 'desktop');
  }

  return mk('Technical term evaluated for ÉCLARIVE', 'OPTIONAL', 'Not currently required in baseline build', 'REALISM_AUDIT.md', 'None', 'REALISM_AUDIT.md', 'desktop');
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const header = [
  'Number',
  'Section',
  'Keyword',
  'TechnicalMeaning',
  'Applicability',
  'ImplementationOrReason',
  'SubsystemAndFiles',
  'RequiredAssetsTools',
  'RuntimeEvidence',
  'PlatformTier',
  'LicensingOrCompatibility',
];

const counts = {};
const lines = [header.join(',')];
for (const row of rows) {
  const c = classify(row.num, row.section, row.keyword);
  counts[c.status] = (counts[c.status] || 0) + 1;
  lines.push(
    [
      row.num,
      row.section,
      row.keyword,
      c.meaning,
      c.status,
      c.impl,
      c.files,
      c.assets,
      c.evidence,
      c.tier,
      c.license,
    ]
      .map(csvCell)
      .join(',')
  );
}

const outPath = path.join(process.cwd(), 'KEYWORD_APPLICABILITY_MATRIX.csv');
fs.writeFileSync(outPath, lines.join('\n') + '\n', 'utf8');
console.log(`WROTE ${rows.length} rows -> ${outPath}`);
console.log('STATUS COUNTS:', counts);
