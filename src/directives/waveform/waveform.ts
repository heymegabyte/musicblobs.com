import {
  AfterViewInit,
  Directive,
  ElementRef,
  HostListener,
  OnDestroy,
  Input,
  Output,
  EventEmitter,
  NgZone
} from "@angular/core";

declare let d3;
declare let window;
declare let $;

@Directive({
  selector: "[waveform]" // Attribute selector
})
export class WaveformDirective implements AfterViewInit, OnDestroy {
  @Input("waveform") waveformType: string;
  @Input("active") active: boolean = true;
  @Output("fadeIn") fadeIn = new EventEmitter<any>();
  endLoop: boolean = false;
  frequencyData = new Uint8Array(600);
  svgHeight: number = 100;
  barPadding: number = 1;
  svgChart;
  animation;
  skip: boolean = false;
  hide: boolean = false;
  _enableAllAnimations;
  _enableAllAnimationsMini;

  constructor(private el: ElementRef, private zone: NgZone) {
  }

  initChart() {
    this.zone.runOutsideAngular(() => {
      this.svgChart = d3
        .select(this.el.nativeElement)
        .append("svg")
        .attr("height", "100%")
        .attr("width", "100%");
      this.svgChart
        .selectAll("rect")
        .data(this.frequencyData)
        .enter()
        .append("rect");
      this.sizeChart();
      window.addEventListener("playingSong", e => {
        this.skip = true;
        this.fadeIn.emit(false);
      });
      window.addEventListener("trackPlaying", () => {
        this.skip = false;
        setTimeout(() => {
          this.fadeIn.emit(true);
        }, 100);
      });
    });
  }

  @HostListener("window:resize", ["$event"])
  sizeChart() {
    this.zone.runOutsideAngular(() => {
      if (this.svgChart && window.ctx) {
        this.svgChart
          .selectAll("rect")
          .data(this.frequencyData)
          .attr("x", (d, i) => {
            return (
              i *
              (this.el.nativeElement.offsetWidth / this.frequencyData.length)
            );
          })
          .attr(
            "width",
            this.el.nativeElement.offsetWidth / this.frequencyData.length + 1
          );
      }
      this.svgHeight = this.el.nativeElement.offsetHeight;
    });
  }

  renderChart() {
    this.zone.runOutsideAngular(() => {
      if (!this.skip && window.enableAllAnimations) {
        if (window.analyser) {
          window.analyser.getByteFrequencyData(this.frequencyData);
        }
        this.svgChart
          .selectAll("rect")
          .data(this.frequencyData)
          .attr("y", d => {
            return this.svgHeight - ((d / 255) * this.svgHeight) / 2;
          })
          .attr("height", d => {
            return (d / 255) * this.svgHeight;
          });
        this.animation = requestAnimationFrame(() => this.renderChart());
      } else {
        this._enableAllAnimations = setTimeout(() => {
          this.renderChart();
        }, 333);
      }
    });
  }

  renderMiniChart() {
    this.zone.runOutsideAngular(() => {
      if (!window.cordova && window.innerWidth > 500) {
        if (!this.skip && this.active && window.enableAllAnimations) {
          if (window.analyser) {
            window.analyser.getByteFrequencyData(this.frequencyData);
          }
          this.svgChart
            .selectAll("rect")
            .data(this.frequencyData)
            .attr("y", d => {
              return this.svgHeight - (d / 255) * this.svgHeight;
            })
            .attr("height", d => {
              return (d / 255) * this.svgHeight;
            });
          this.animation = requestAnimationFrame(() => this.renderMiniChart());
        } else {
          this._enableAllAnimationsMini = setTimeout(() => {
            this.renderMiniChart();
          }, 333);
        }
      }
    });
  }

  ngAfterViewInit() {
    this.zone.runOutsideAngular(() => {
      $(document).ready(() => {
        let AudioContext =
          window.AudioContext || window.webkitAudioContext || false;
        if (AudioContext && (!window.ctx || !window.analyser)) {
          window.ctx = new AudioContext();
          window.analyser = window.ctx.createAnalyser();
        }
        if (window.ctx) {
          this.svgHeight = this.el.nativeElement.offsetHeight;
          this.initChart();
          if (this.waveformType === "play-bar") {
            this.animation = requestAnimationFrame(() =>
              this.renderMiniChart()
            );
          } else {
            this.animation = requestAnimationFrame(() => this.renderChart());
          }
        }
      });
    });
  }

  ngOnDestroy() {
    clearTimeout(this._enableAllAnimations);
    clearTimeout(this._enableAllAnimationsMini);
    cancelAnimationFrame(this.animation);
    $(document).ready(() => {
      if (window.ctx) {
        //d3.select(this.el.nativeElement).remove();
        this.endLoop = true;
      }
    });
  }
}
